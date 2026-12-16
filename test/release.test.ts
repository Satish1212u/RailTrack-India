import {afterEach,describe,it,expect,vi} from "vitest";
import {RailEngineProvider} from "@/lib/providers/railEngine";
import {dateSchema} from "@/lib/validations/railway";
import {MockRailwayProvider} from "@/lib/providers/mockRailway";

const api = new RailEngineProvider({apiKey:"test-only"});
const record={trainNumber:"12951",trainName:"NDLS TEJAS RAJ",journeyDate:"2026-12-16",status:"RUNNING",delayMinutes:3,observedAt:"2026-12-16T09:30:00Z",eta:{value:"2026-12-16T11:50:00Z"},nextStation:{code:"BVI"}};
const reply=(data:unknown,status=200)=>vi.stubGlobal("fetch",vi.fn(async()=>Response.json({data},{status})));
afterEach(()=>vi.unstubAllGlobals());
describe("Release checks",()=>{
 it("rejects impossible dates",()=>expect(dateSchema.safeParse("2026-02-29").success).toBe(false));
 it("accepts leap days",()=>expect(dateSchema.safeParse("2028-02-29").success).toBe(true));
 it("rejects a different train",async()=>{reply(record);await expect(api.lookupTrain("12566")).rejects.toMatchObject({status:502})});
 it("rejects a different day",async()=>{reply(record);await expect(api.getTrainStatus("12951","2026-12-15")).rejects.toMatchObject({status:502})});
 it("formats ETA in IST",async()=>{reply(record);expect((await api.getTrainStatus("12951")).nextStation?.expectedArrival).toBe("17:20")});
 it("does not invent an update time",async()=>{reply({...record,observedAt:null});expect((await api.getTrainStatus("12951")).freshness).toBe("CACHED")});
 it("does not fabricate stops",async()=>{reply(null,429);await expect(api.getTrainRoute("12951")).rejects.toMatchObject({status:429})});
 it("never falls back to a fake delay",async()=>{reply(null,429);await expect(api.getTrainStatus("12951")).rejects.toMatchObject({status:429})});
 it("supports full names during search outages",async()=>{reply(null,429);expect((await api.searchTrain("Bihar Sampark Kranti"))[0].trainNumber).toBe("12566")});
 it("keeps scheduled times distinct from estimates",async()=>{
   reply({...record,eta:{source:"SCHEDULED",value:"2026-12-16T11:50:00Z"}});
   expect((await api.getTrainStatus("12951")).nextStation).toMatchObject({scheduledArrival:"17:20",expectedArrival:"--:--"});
 });
 it("labels demo status",async()=>expect((await new MockRailwayProvider().getTrainStatus("12951")).freshness).toBe("FIXTURE"));
});
