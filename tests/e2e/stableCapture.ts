/** Visual QA capture guard. Settle each capture independently of any expected
 * baseline and demand exact encoded PNG equality twice consecutively.
 * Unsettled sources fail instead of selecting the nearest expected image. */
export async function captureStablePng(capture:(attempt:number)=>Promise<Buffer>, maxCaptures=5):Promise<Buffer>{
  if(!Number.isInteger(maxCaptures)||maxCaptures<2)throw Error("Stable capture requires at least two attempts.");
  let previous:Buffer|undefined;
  for(let attempt=1;attempt<=maxCaptures;attempt++){
    const current=await capture(attempt);
    if(previous?.equals(current))return current;
    previous=current;
  }
  throw Error(`Visual capture did not settle to two consecutive identical PNGs within ${maxCaptures} attempts.`);
}
