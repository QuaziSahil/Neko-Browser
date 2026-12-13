import {chromium} from 'playwright';
export async function launch(args=[]){
 const options={headless:true,args:['--disable-background-timer-throttling','--disable-renderer-backgrounding',...args]};
 for (const channel of ['chrome','msedge',undefined]){
  try {return await chromium.launch({...options,channel})}catch(e){if(!channel)throw e}
 }
}
