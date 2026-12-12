import { normalizeProfile, type Profile } from "./types";

export const GUEST_PROFILE: Profile = normalizeProfile({
  id: "default",
  name: "Your child",
  age: 8,
  grade: "",
  allergies: [],
  diet: "everything",
  avoids: [],
  nutFreeSchool: false,
  noReheat: false,
});
