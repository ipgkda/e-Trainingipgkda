const URL_API = "https://script.google.com/macros/s/AKfycbyLk0Vgzob3TYSff0k5hhm5bqpej7Bbd8rnb1EV5LHqpczUAD95XEa48dAIv4MhlTRAnQ/exec";
const KOD = process.argv[2] || "LS-E79LFY";
async function pos(muatan) {
  const r = await fetch(URL_API, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=utf-8" },
    body: JSON.stringify(muatan),
    redirect: "follow"
  });
  const teks = await r.text();
  let j = null;
  try { j = JSON.parse(teks); } catch (e) { /* bukan json */ }
  return { status: r.status, teks: teks.slice(0, 600), json: j };
}
const ping = await fetch(URL_API + "?action=ping");
console.log("ping:", ping.status, (await ping.text()).slice(0, 200));
const r = await pos({ action: "getTugasan", kod: KOD });
console.log("getTugasan:", r.status, r.teks);
if (r.json && r.json.ok) {
  console.log("ringkasan:", JSON.stringify(r.json.ringkasan));
  console.log("bilangan tugasan:", r.json.tugasan.length);
  console.log("contoh 2:", JSON.stringify(r.json.tugasan.slice(0, 2), null, 1).slice(0, 1200));
}
