import { supabase, isSupabaseConfigured } from "@/lib/supabase";

// Weekly totals from the star pet. The star sends them to /api/pet-log.
export type PetWeek = {
  volleyball: number;
  tennis: number;
  gym: number;
  hike: number;
  friends: number;
  projects: number;
};

// Keyed by the Monday of the week, like "2027-01-04". Null if they can't be read.
export async function getPetWeeks(): Promise<Record<string, PetWeek> | null> {
  if (!isSupabaseConfigured) return null;
  const { data, error } = await supabase
    .from("pet_weeks")
    .select("week_start, volleyball, tennis, gym, hike, friends, projects");
  if (error || !data) return null;

  const weeks: Record<string, PetWeek> = {};
  for (const { week_start, ...totals } of data) weeks[week_start] = totals;
  return weeks;
}
