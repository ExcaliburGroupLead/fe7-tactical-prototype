import { describe,it,expect } from "vitest";
import { captureStablePng } from "./stableCapture";

describe("independent visual capture settling",()=>{
  it("returns only after two consecutive identical byte buffers",async()=>{
    const seen:number[]=[];
    const result=await captureStablePng(async attempt=>{
      seen.push(attempt);return Buffer.from(attempt===1?"different pixel":"settled");
    });
    expect(seen).toEqual([1,2,3]);expect(result.toString()).toBe("settled");
  });
  it("does not accept nonconsecutive equality and fails on an unsettled source",async()=>{
    const seen:number[]=[];
    await expect(captureStablePng(async attempt=>{
      seen.push(attempt);return Buffer.from(attempt%2===0?"B":"A");
    },4)).rejects.toThrow("did not settle");
    expect(seen).toEqual([1,2,3,4]);
  });
  it("does not choose a baseline: distinct stable images remain distinct",async()=>{
    const a=await captureStablePng(async()=>Buffer.from("A"));
    const b=await captureStablePng(async()=>Buffer.from("B"));
    expect(a.equals(b)).toBe(false);
  });
});
