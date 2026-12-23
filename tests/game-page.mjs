// WebKit's emulated offline mode rejects even the local file navigation.
// Block network URLs before loading the HTML there. Keep Chromium's native
// offline mode, and flag accidental HTTP(S) requests in both engines.
export async function gamePage(browser,{offline,...settings}){
  const page=await browser.newPage({...settings,offline:offline&&browser.browserType().name()!=='webkit'})
  if(offline){
    await page.route(/^https?:/,route=>route.abort('internetdisconnected'))
    await page.routeWebSocket(/^wss?:/,socket=>socket.close())
  }
  return page
}
