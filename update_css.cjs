const fs = require('fs');
const styles = `@import "tailwindcss";

:root{
  --tinder-red:#FE3C72;
  --tinder-pink:#FF6B6B;
  --tinder-orange:#FF7854;
  --grad:linear-gradient(135deg,#FE3C72,#FF6B6B,#FF7854);
  --gold:linear-gradient(135deg,#FFD700,#FFA500);
  --green:#21D07A;
  --blue:#00B2FF;
  --purple:#D6002F;
  --bg:#000000;
  --bg2:#121212;
  --bg3:#1C1C1C;
  --bg4:#2A2A2A;
  --card:#1A1A1A;
  --border:rgba(255,255,255,0.08);
  --text:#FFFFFF;
  --t2:rgba(255,255,255,0.7);
  --t3:rgba(255,255,255,0.4);
  --shadow:0 8px 32px rgba(254,60,114,0.15);
}
*{box-sizing:border-box;margin:0;padding:0;-webkit-tap-highlight-color:transparent;}
html,body{height:100%;margin:0;background:#000;font-family:'Nunito',sans-serif;color:var(--text);}
button{font-family:inherit;cursor:pointer;border:none;}
input,textarea{font-family:inherit;}

@keyframes bounce{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
@keyframes typing{0%,100%{opacity:.3;transform:translateY(0)}50%{opacity:1;transform:translateY(-4px)}}

.type-card:hover{border-color:var(--tinder-red)!important;transform:scale(1.02);}
.bw{display:flex;flex-direction:column;}
.bw.me{align-items:flex-end;}
.bw.them{align-items:flex-start;}
.bubble{max-width:80%;padding:12px 16px;border-radius:18px;font-size:14px;line-height:1.5;margin-bottom:4px;}
.bubble.me{background:var(--grad);color:#fff;border-bottom-right-radius:4px;}
.bubble.them{background:var(--bg3);color:var(--text);border-bottom-left-radius:4px;}

.cstack{position:relative;width:100%;height:100%;max-width:380px;margin: 0 auto;}
.scard{position:absolute;inset:0;border-radius:18px;overflow:hidden;background:var(--bg3);box-shadow:0 10px 40px rgba(0,0,0,.7);user-select:none;display:flex;flex-direction:column;touch-action:none;}
.cphoto{flex:0 0 64%;position:relative;overflow:hidden;background:var(--bg3);display:flex;align-items:center;justify-content:center;font-size:80px;}
.cphoto img{width:100%;height:100%;object-fit:cover;position:absolute;inset:0;}
.cgrad{position:absolute;bottom:0;left:0;right:0;height:70%;background:linear-gradient(to top,rgba(0,0,0,.97) 0%,transparent 100%);z-index:1;}
.clive{position:absolute;top:12px;left:12px;background:var(--tinder-red);color:#fff;font-size:10px;font-weight:800;padding:3px 9px;border-radius:20px;z-index:5;}
.ccompat{position:absolute;top:12px;right:12px;background:var(--green);color:#000;font-size:10px;font-weight:900;padding:4px 10px;border-radius:20px;z-index:5;}
.stamp{position:absolute;top:40px;border:4px solid;font-size:24px;font-weight:900;padding:7px 14px;border-radius:8px;opacity:0;z-index:10;}
.sl{right:16px;color:#00E676;border-color:#00E676;transform:rotate(15deg);}
.sn{left:16px;color:var(--tinder-red);border-color:var(--tinder-red);transform:rotate(-15deg);}

.cinfo{flex:1;padding:12px 14px 10px;background:var(--bg3);overflow-y:auto;z-index:2;position:relative;}
.cname{font-size:23px;font-weight:900;}
.csub{font-size:12px;color:var(--t2);margin:4px 0 7px;display:flex;gap:5px;flex-wrap:wrap;}
.ctag{font-size:10.5px;font-weight:700;padding:4px 10px;border-radius:20px;border:1.5px solid rgba(255,255,255,.3);}
.cbio{font-size:12px;color:var(--t2);line-height:1.55;margin-bottom:8px;}
.crev{margin-top:8px;padding-top:8px;border-top:1px solid var(--border);}
.crev-item{background:rgba(0,0,0,.3);border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:12px;}
.crev-stars{color:#FFD700;font-size:11px;margin-bottom:3px;}

.topbar{display:flex;align-items:center;justify-content:space-between;padding:14px 18px 10px;}
.logo{font-size:26px;font-weight:900;background:var(--grad);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:-0.5px;}
.tic{width:38px;height:38px;border-radius:50%;background:var(--bg3);border:1px solid var(--border);display:flex;align-items:center;justify-content:center;font-size:17px;cursor:pointer;position:relative;}

.abtn{border-radius:50%;display:flex;align-items:center;justify-content:center;transition:transform .1s,box-shadow .1s;box-shadow:0 4px 20px rgba(0,0,0,.4);cursor:pointer;}
.abtn:active{transform:scale(.92);box-shadow:0 2px 10px rgba(0,0,0,.3);}
.abtn.sm{width:46px;height:46px;background:var(--bg3);}
.abtn.lg{width:62px;height:62px;}
.abn{background:linear-gradient(135deg,#FF4458,#FF6B6B);}
.abl{background:linear-gradient(135deg,#00E676,#00BCD4);}

.ni{flex:1;display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer;opacity:.38;transition:opacity .15s;background:none;color:var(--text);}
.ni.active{opacity:1;}
.nbdg{position:absolute;top:-4px;right:-4px;background:var(--tinder-red);color:#fff;font-size:9px;font-weight:900;min-width:16px;height:16px;border-radius:8px;display:flex;align-items:center;justify-content:center;padding:0 3px;}

.hide-scrollbar {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
.hide-scrollbar::-webkit-scrollbar {
  display: none;
}

.mbtn{width:270px;padding:15px;border-radius:50px;background:var(--grad);border:none;color:#fff;font-size:15px;font-weight:800;margin-bottom:12px;cursor:pointer;}
`;
fs.writeFileSync('src/index.css', styles);
console.log('done index.css');
