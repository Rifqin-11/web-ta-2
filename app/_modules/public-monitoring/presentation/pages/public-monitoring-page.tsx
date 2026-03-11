import { GetLiveBuggies } from "../../application/use-cases/get-live-buggies";
import { MockBuggyRepository } from "../../infrastructure/repositories/mock-buggy-repository";
import { PublicMonitoringShell } from "../components/public-monitoring-shell";

export async function PublicMonitoringPage() {
  const buggyRepository = new MockBuggyRepository();
  const getLiveBuggies = new GetLiveBuggies(buggyRepository);
  const buggies = await getLiveBuggies.execute();

  return <PublicMonitoringShell initialBuggies={buggies} />;
}
