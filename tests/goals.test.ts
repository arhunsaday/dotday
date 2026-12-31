import { describe, expect, it } from "vitest"
import { cellColor, formatCriterionValue, isGood, OFF_CELL, REST_CELL, type Criterion, type DayEntry } from "@/lib/criteria"
import { goalAt, goalProgress, isRestDay, latestGoal, nextMonday } from "@/lib/goals"
import { PRESETS } from "@/lib/criterion-presets"
import { PALETTE } from "@/lib/criteria"

const gym:Criterion={id:"gym",name:"Gym",type:"boolean",inverted:false,color:"#fb923c",unit:null,step:1,goals:[
  {kind:"weekly",count:3,effectiveOn:"2026-12-28"},
  {kind:"weekdays",days:[0,2,4],effectiveOn:"2027-01-04"},
]}
const e=(day:string,value?:number):DayEntry=>({day,rating:3,note:"",tags:[],values:value===undefined?{}:{gym:value}})
describe("flexible goals",()=>{
 it("starts next Monday and keeps historical defaults",()=>{
   expect(nextMonday("2026-12-24")).toBe("2026-12-28")
   expect(nextMonday("2026-12-28")).toBe("2027-01-04")
   expect(goalAt(gym,"2026-12-27")).toEqual({kind:"daily"})
   expect(latestGoal(gym,"2026-12-31").kind).toBe("weekdays")
 })
 it("counts unique good days in selected week through selected day",()=>{
   expect(goalProgress(gym,[e("2026-12-27",1),e("2026-12-28",1),e("2026-12-28",1),e("2026-12-29",0),e("2026-12-30",1),e("2027-01-01",1)],"2026-12-30")).toEqual({done:2,target:3})
 })
 it("only fixed scheduled days count toward weekly progress; rest is neutral",()=>{
   expect(isRestDay(gym,"2027-01-05")).toBe(true)
   expect(goalProgress(gym,[e("2027-01-04",1),e("2027-01-05",1),e("2027-01-06",0)],"2027-01-06")).toEqual({done:1,target:3})
   expect(cellColor("gym",[gym],e("2027-01-05",0))).toBe(REST_CELL)
   expect(cellColor("gym",[gym],e("2027-01-04",0))).toBe(OFF_CELL)
   expect(cellColor("gym",[gym],e("2027-01-05",1))).toBe(gym.color)
   expect(cellColor("gym",[gym],e("2026-12-28",0))).toBe(REST_CELL)
   expect(cellColor("gym",[gym],e("2026-12-27",0))).toBe(OFF_CELL)
 })
 it("keeps duration and time numeric, never a good/bad judgment",()=>{
   expect(formatCriterionValue({...gym,type:"time"},1439)).toBe("23:59")
   expect(formatCriterionValue({...gym,type:"duration"},95)).toBe("1h 35m")
   expect(isGood({...gym,type:"duration"},95)).toBeNull()
   expect(isGood({...gym,type:"time"},0)).toBeNull()
 })
 it("presets use valid colors",()=>{expect(PRESETS.flatMap(g=>g.items).every(p=>PALETTE.includes(p.color))).toBe(true)})
 it("treats a custom choice as neither numeric nor a yes/no habit",()=>{
   const mood:Criterion={id:"mood",name:"Job",type:"choice",inverted:false,color:"#ef4444",unit:null,step:1,options:[{id:1,label:"Ok",color:"#ef4444"},{id:2,label:"Off",color:"#27272a"}]}
   expect(isGood(mood,1)).toBeNull()
   expect(cellColor("mood",[mood],{day:"2026-12-01",rating:3,note:"",tags:[],values:{mood:2}})).toBe("#27272a")
 })
})
