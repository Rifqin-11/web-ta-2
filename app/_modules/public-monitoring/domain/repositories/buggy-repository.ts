import type { Buggy } from "../entities/buggy";

export interface BuggyRepository {
  getLiveBuggies(): Promise<Buggy[]>;
}
