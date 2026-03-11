import type { Buggy } from "../../domain/entities/buggy";
import type { BuggyRepository } from "../../domain/repositories/buggy-repository";

export class GetLiveBuggies {
  constructor(private readonly buggyRepository: BuggyRepository) {}

  execute(): Promise<Buggy[]> {
    return this.buggyRepository.getLiveBuggies();
  }
}
