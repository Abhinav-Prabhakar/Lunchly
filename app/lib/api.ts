"use client";

import type { AnalysisResult, Profile, Scan, WeekPlan } from "./types";

export class ApiError extends Error {
  code: string;
  status: number;

  constructor(message: string, code = "unknown", status = 0) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}

const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const MAX_IMAGE_EDGE = 1280;

type CompressedImage = {
  dataUrl: string;
  width: number;
  height: number;
};

async function loadBitmap(file: File): Promise<ImageBitmap | HTMLImageElement> {
  try {
    return await createImageBitmap(file);
  } catch {
    return await new Promise<HTMLImageElement>((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const image = new Image();
      image.onload = () => {
        URL.revokeObjectURL(url);
        resolve(image);
      };
      image.onerror = () => {
        URL.revokeObjectURL(url);
        reject(
          new ApiError(
            "This browser could not open that photo. A JPEG or a screenshot works best.",
            "bad_file",
          ),
        );
      };
      image.src = url;
    });
  }
}

/** Downscale and re-encode to JPEG so uploads stay small and fast. */
export async function compressImage(file: File): Promise<CompressedImage> {
  if (!file.type.startsWith("image/")) {
    throw new ApiError(
      "That file is not a photo. Choose a JPEG or PNG.",
      "bad_file",
    );
  }

  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ApiError(
      "That photo is over 25 MB. Try a smaller one or take a new shot.",
      "too_large",
    );
  }

  const bitmap = await loadBitmap(file);
  const sourceWidth = "width" in bitmap ? bitmap.width : 0;
  const sourceHeight = "height" in bitmap ? bitmap.height : 0;

  if (!sourceWidth || !sourceHeight) {
    throw new ApiError("That photo looks empty. Try another one.", "bad_file");
  }

  const scale = Math.min(
    1,
    MAX_IMAGE_EDGE / Math.max(sourceWidth, sourceHeight),
  );
  const width = Math.max(1, Math.round(sourceWidth * scale));
  const height = Math.max(1, Math.round(sourceHeight * scale));

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");

  if (!context) {
    throw new ApiError(
      "This browser could not prepare the photo. Try another browser.",
      "canvas",
    );
  }

  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, width, height);

  if ("close" in bitmap && typeof bitmap.close === "function") {
    bitmap.close();
  }

  return {
    dataUrl: canvas.toDataURL("image/jpeg", 0.84),
    width,
    height,
  };
}

async function postJson<T>(
  path: string,
  body: unknown,
  timeoutMs: number,
): Promise<T> {
  let response: Response;

  try {
    response = await fetch(path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (cause) {
    const timedOut =
      cause instanceof DOMException && cause.name === "TimeoutError";
    throw new ApiError(
      timedOut
        ? "That took longer than expected. Try again in a moment."
        : "Could not reach the kitchen. Check your connection and try again.",
      timedOut ? "timeout" : "network",
    );
  }

  const raw = await response.text();
  let payload: unknown = null;

  try {
    payload = raw ? JSON.parse(raw) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const error = payload as {
      error?: unknown;
      code?: unknown;
    } | null;

    throw new ApiError(
      typeof error?.error === "string" && error.error.trim()
        ? error.error
        : "Something went wrong on the way to the kitchen.",
      typeof error?.code === "string" ? error.code : "server",
      response.status,
    );
  }

  if (!payload || typeof payload !== "object") {
    throw new ApiError(
      "The kitchen sent back an unreadable answer. Try again.",
      "bad_response",
      response.status,
    );
  }

  return payload as T;
}

export async function analyzePhoto(
  image: string,
  profile: Profile,
): Promise<AnalysisResult> {
  const payload = await postJson<{ result: AnalysisResult }>(
    "/api/analyze",
    { image, profile },
    70_000,
  );

  if (!payload.result || !Array.isArray(payload.result.foods)) {
    throw new ApiError(
      "The analysis came back incomplete. Try the photo again.",
      "bad_response",
    );
  }

  return payload.result;
}

/** Only the fields the planner needs — never send saved photos. */
export function scansForPlan(scans: Scan[]): unknown[] {
  return scans.slice(0, 6).map((scan) => ({
    createdAt: scan.createdAt,
    foods: scan.foods.map((food) => food.name),
    score: scan.score.overall,
    cameHome: scan.cameHome,
    leftovers: scan.leftovers.map((item) => item.item),
  }));
}

export async function requestPlan(
  profile: Profile,
  scans: Scan[],
): Promise<WeekPlan> {
  const payload = await postJson<{ plan: WeekPlan }>(
    "/api/plan",
    { profile, scans: scansForPlan(scans) },
    90_000,
  );

  if (!payload.plan || !Array.isArray(payload.plan.days)) {
    throw new ApiError(
      "The planner came back incomplete.",
      "bad_response",
    );
  }

  return payload.plan;
}
