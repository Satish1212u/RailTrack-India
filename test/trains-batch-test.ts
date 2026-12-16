import { RailEngineProvider } from "../lib/providers/railEngine";

async function runTest() {
  const provider = new RailEngineProvider({
    baseUrl: "https://railway-engine.apkscope.workers.dev",
    apiKey: process.env.RAILWAY_API_KEY || "",
  });

  const testTrains = ["12566", "15565", "12996", "12951", "12002", "22436", "12301", "12626"];

  console.log("=== TESTING RAILWAY ENGINE API WITH MULTIPLE TRAINS ===");

  for (const trainNumber of testTrains) {
    console.log(`\n-----------------------------------------`);
    console.log(`[TRAIN ${trainNumber}]`);
    try {
      const lookup = await provider.lookupTrain(trainNumber);
      console.log(`  Lookup: Success`);
      console.log(`  Name: ${lookup.trainName}`);
      console.log(`  Route: ${lookup.source} (${lookup.sourceCode || "?"}) -> ${lookup.destination} (${lookup.destinationCode || "?"})`);
    } catch (err: any) {
      console.log(`  Lookup Failed: ${err.message} (status: ${err.status})`);
    }

    try {
      const status = await provider.getTrainStatus(trainNumber);
      console.log(`  Live Status: ${status.runningState}`);
      console.log(`  Delay: ${status.delayMinutes} mins`);
      console.log(`  Current Station: ${status.currentStation ? `${status.currentStation.name} (${status.currentStation.code})` : "N/A"}`);
      console.log(`  Next Station: ${status.nextStation ? `${status.nextStation.name} (${status.nextStation.code})` : "N/A"}`);
      console.log(`  Progress: ${status.progressPercentage}%`);
    } catch (err: any) {
      console.log(`  Status Failed: ${err.message} (status: ${err.status})`);
    }

    try {
      const route = await provider.getTrainRoute(trainNumber);
      console.log(`  Route Stops: ${route.stops.length} stations`);
      console.log(`  Start: ${route.stops[0]?.station?.name} (${route.stops[0]?.station?.code})`);
      console.log(`  End: ${route.stops[route.stops.length - 1]?.station?.name} (${route.stops[route.stops.length - 1]?.station?.code})`);
    } catch (err: any) {
      console.log(`  Route Failed: ${err.message}`);
    }
  }
}

runTest();
