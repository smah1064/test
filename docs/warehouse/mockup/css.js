// Styles for the warehouse pictures only (the dashboard around them is the real one: its menu, header, na-* and btn).
module.exports = `
.whm{--ink:#171a21;--ink2:#4a5160;--line:#e3e6ec;--soft:#f6f7f9;--red:#b42318;--amber:#8a5a00;--green:#0f5c2e;--blue:#2a44b8;--brand:#ca3d1a;font-size:14.5px;color:var(--ink)}
.whm *{box-sizing:border-box}
.whm .proto{display:inline-block;background:#171a21;color:#fff;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:700;margin:0 0 8px}
.whm .lead{color:var(--ink2);margin:0 0 12px;line-height:1.7}
.whm .parts{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px;padding-bottom:14px;border-bottom:1px solid var(--line)}
.whm .part{min-height:44px;padding:0 16px;border:1px solid var(--line);border-radius:12px;background:#fff;font-weight:700;font-size:14.5px;display:inline-flex;align-items:center;gap:6px;color:var(--ink)}
.whm .part.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.whm .part .n{font-size:11.5px;background:#fff1c2;color:#6b4a00;border-radius:999px;padding:0 7px}
.whm .part.on .n{background:#fff;color:var(--ink)}
.whm .mg{font-size:11px;font-weight:700;color:#6b4a00;background:#fff1c2;border-radius:999px;padding:1px 8px;white-space:nowrap}
.whm .tg{display:inline-block;padding:1px 9px;border-radius:999px;background:#eef1f6;color:#2b3140;font-size:12.5px;font-weight:700;white-space:nowrap;vertical-align:middle}
.whm .tg.red{background:#fde4e1;color:#9b1c12}.whm .tg.amber{background:#fff1c2;color:#6b4a00}.whm .tg.green{background:#dcf3e4;color:#0f5c2e}.whm .tg.blue{background:#e7ecff;color:#2a44b8}.whm .tg.dark{background:#171a21;color:#fff}.whm .tg.violet{background:#efe6ff;color:#5b2ab8}
.whm .wcard{background:#fff;border:1px solid var(--line);border-radius:14px;padding:16px;margin-bottom:14px;min-width:0}
.whm .wcard.dash{border-style:dashed;background:#fbfcff}
.whm h2{font-size:18px;margin:0 0 10px}
.whm h2 small,.whm h3 small{display:block;font-size:13px;font-weight:400;color:var(--ink2);margin-top:2px}
.whm h3{font-size:15.5px;margin:0 0 8px}
.whm .whead{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;margin-bottom:10px}
.whm .whead h2{margin:0}
.whm .wacts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.whm .btn{min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap}
.whm .btn.sm{min-height:40px}
.whm .muted{color:var(--ink2)}.whm .small{font-size:13px}
.whm .link{color:var(--brand);font-weight:700;text-decoration:underline;text-underline-offset:3px}
.whm .wnums{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin-bottom:14px}
.whm .wnums.four{grid-template-columns:repeat(4,minmax(0,1fr))}
.whm .wnum{padding:14px 16px;background:#fff;border:1px solid var(--line);border-radius:14px;min-width:0}
.whm .wnum b{display:block;font-size:22px}.whm .wnum span{color:var(--ink2);font-size:13.5px}
.whm .wnum small{display:block;color:var(--ink2);font-size:12.5px;margin-top:2px}
.whm .wnum.warn b{color:var(--amber)}.whm .wnum.bad b{color:var(--red)}.whm .wnum.good b{color:var(--green)}
.whm .wnum.lock{background:var(--soft)}
.whm .g2{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:start}
.whm .g2.even{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.whm .g3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;align-items:start}
.whm .g2>.wcard,.whm .g3>.wcard{margin-bottom:0}
.whm .stack>.wcard{margin-bottom:14px}
.whm .wrows{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.whm .wrow{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 14px;border-top:1px solid var(--line);background:#fff}
.whm .wrow:first-child{border-top:0}
.whm .wrow b{font-size:15px}.whm .wrow small{display:block;color:var(--ink2);font-size:13px;line-height:1.6}
.whm .wrow .wacts{justify-content:flex-end;flex-wrap:nowrap}
.whm .ico{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:#f1f3f6;font-size:18px;flex:none}
.whm .ico.amber{background:#fff1c2}.whm .ico.red{background:#fde4e1}.whm .ico.green{background:#dcf3e4}.whm .ico.blue{background:#e7ecff}.whm .ico.violet{background:#efe6ff}
.whm .q{text-align:end;white-space:nowrap}.whm .q b{font-size:17px;display:block}.whm .q small{font-size:12.5px}
.whm table.wt{width:100%;border-collapse:collapse;font-size:14px}
.whm table.wt th{font-size:12.5px;color:var(--ink2);font-weight:700;text-align:start;padding:8px 10px;border-bottom:1px solid var(--line);background:var(--soft);white-space:nowrap}
.whm table.wt td{padding:9px 10px;border-bottom:1px solid #eef0f4;vertical-align:middle}
.whm table.wt td small{display:block;color:var(--ink2);font-size:12.5px}
.whm table.wt .n{text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums}
.whm table.wt tr.flag td{background:#fff8e6}.whm table.wt tr.bad td{background:#fdf3f2}.whm table.wt tr.ok td{background:#f3fbf6}
.whm table.wt tfoot td{font-weight:800;border-top:2px solid var(--ink);border-bottom:0;background:var(--soft)}
.whm .rule{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:9px 12px;font-size:13.5px;color:var(--ink2);margin-bottom:14px;line-height:1.6}
.whm .rule b{color:var(--ink)}
.whm .rule.warn{background:#fff8e6;border-color:#f3d48a}.whm .rule.ok{background:#eaf7ef;border-color:#a9dcbc;color:#0f5c2e}.whm .rule.bad{background:#fdf3f2;border-color:#f0b8b1;color:#9b1c12}
.whm .wchips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.whm .wchip{min-height:40px;padding:0 14px;border:1px solid var(--line);border-radius:999px;background:#fff;font-weight:700;font-size:13.5px;display:inline-flex;align-items:center;gap:6px}
.whm .wchip.on{background:var(--ink);color:#fff;border-color:var(--ink)}
.whm .wchip small{font-weight:400;opacity:.75}
.whm .wfind{display:flex;align-items:center;gap:8px;min-height:44px;border:1px solid var(--line);border-radius:12px;padding:0 12px;background:#fff;color:var(--ink2);flex:1 1 260px}
.whm .wtool{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}
.whm .f{display:block;font-size:13px;font-weight:700;color:var(--ink2);margin:0 0 5px}
.whm .win{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;border:1px solid #cfd4dc;border-radius:10px;padding:0 12px;background:#fff;font-size:14.5px}
.whm .win.big{font-size:20px;font-weight:800;justify-content:center}
.whm .win.focus{border-color:var(--ink);box-shadow:0 0 0 3px rgba(23,26,33,.12)}
.whm .win.bad{border-color:#e0786b;background:#fff7f6}
.whm .win.dim{background:var(--soft);color:var(--ink2)}
.whm .fg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:12px}
.whm .fg.two{grid-template-columns:repeat(2,minmax(0,1fr))}
.whm .scan{display:inline-flex;align-items:center;gap:6px}
/* the size × colour grid */
.whm .grid-wrap{overflow:hidden}
.whm table.vg{border-collapse:separate;border-spacing:6px;width:100%;table-layout:fixed;margin:0 -6px}
.whm table.vg th{font-size:12.5px;color:var(--ink2);font-weight:700;text-align:center;padding:2px}
.whm table.vg th.c{text-align:start;white-space:nowrap}
.whm table.vg td{background:#fff;border:1px solid var(--line);border-radius:10px;text-align:center;padding:6px 2px;line-height:1.25}
.whm table.vg td b{display:block;font-size:18px}
.whm table.vg td small{display:block;font-size:11px;color:var(--ink2);white-space:nowrap}
.whm table.vg td.low{background:#fff8e6;border-color:#f3d48a}.whm table.vg td.low b{color:var(--amber)}
.whm table.vg td.out{background:#fdf3f2;border-color:#f0b8b1}.whm table.vg td.out b{color:var(--red)}
.whm table.vg td.po{background:repeating-linear-gradient(135deg,#f6f7f9 0 6px,#fff 6px 12px);border-style:dashed}
.whm table.vg td.po b{font-size:12.5px;color:#5b2ab8}
.whm table.vg td.hs b{font-size:12.5px;color:var(--blue)}
.whm table.vg td.inp{padding:0;border:0;background:transparent}
.whm table.vg td.inp span{display:flex;align-items:center;justify-content:center;min-height:40px;border:1px solid #cfd4dc;border-radius:8px;font-weight:800;font-size:16px}
.whm table.vg td.inp span.e{color:#b9bfca;font-weight:400}
.whm .sw{display:inline-block;width:12px;height:12px;border-radius:50%;border:1px solid #c9ced8;vertical-align:-1px;margin-inline-end:6px}
.whm .legend{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--ink2);margin-top:8px}
.whm .legend i{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid var(--line);vertical-align:-2px;margin-inline-end:5px}
/* a printed slip */
.whm .paper{background:#fff;border:1px solid #cfd4dc;border-radius:6px;box-shadow:0 2px 10px rgba(0,0,0,.08);padding:22px 24px;max-width:560px}
.whm .paper .ph{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:2px solid var(--ink);padding-bottom:10px;margin-bottom:12px}
.whm .paper .ph b{font-size:19px;display:block}
.whm .paper .sig{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:22px}
.whm .paper .sig div{border-top:1px dashed #8a90a0;padding-top:6px;font-size:12.5px;color:var(--ink2);min-height:52px}
.whm .paper .sig div.signed{font-family:'Segoe Script','Brush Script MT',cursive;font-size:16px;color:#1b3a8a}
.whm .logo{font-weight:900;font-size:20px;letter-spacing:.5px}
/* photos */
.whm .phot{display:inline-grid;place-items:center;width:64px;height:64px;border-radius:10px;background:linear-gradient(135deg,#e9ecf2,#d7dce5);border:1px solid #cfd4dc;font-size:22px;vertical-align:middle}
.whm .phot.add{background:#fafbfc;border-style:dashed;font-size:12px;font-weight:700;color:var(--ink2);text-align:center;line-height:1.4}
/* the production card */
.whm .pcard{border:1px solid var(--line);border-radius:14px;padding:12px 14px;background:#fff;display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:12px;align-items:center;margin-bottom:10px}
.whm .pcard .wthumb{width:64px;height:64px;border-radius:10px;background:#20232b;display:grid;place-items:center;color:#fff;font-size:26px}
.whm .pcard .wthumb.white{background:#f1f3f6;color:#171a21}
.whm .wline{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:6px;font-size:13px}
/* toggles */
.whm .tick{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:12px;align-items:center;padding:11px 14px;border-top:1px solid var(--line)}
.whm .tick:first-child{border-top:0}
.whm .tick b{font-size:14.5px}.whm .tick small{display:block;color:var(--ink2);font-size:12.5px}
.whm .sw2{width:52px;height:30px;border-radius:999px;background:#cfd4dc;position:relative;flex:none}
.whm .sw2::after{content:"";position:absolute;top:3px;inset-inline-start:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25)}
.whm .sw2.on{background:#0f7a3d}
.whm .sw2.on::after{inset-inline-start:25px}
.whm .sw2.lock{opacity:.55}
.whm .tick.changed{background:#fff8e6}
/* QR labels */
.whm .sheet{background:#fff;border:1px solid #cfd4dc;box-shadow:0 2px 10px rgba(0,0,0,.08);padding:14px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;max-width:640px}
.whm .lab{border:1px dashed #b9bfca;border-radius:6px;padding:8px;display:grid;grid-template-columns:64px minmax(0,1fr);gap:8px;align-items:center;min-height:86px}
.whm .lab b{font-size:13px;display:block;line-height:1.35}.whm .lab small{display:block;font-size:11px;color:var(--ink2)}
.whm .lab code{font-size:12px;font-weight:700;direction:ltr;unicode-bidi:isolate}
.whm .qr{width:64px;height:64px;display:block}
.whm .phone{width:300px;border:10px solid #171a21;border-radius:36px;background:#000;overflow:hidden;position:relative;flex:none}
.whm .phone .cam{height:330px;background:linear-gradient(160deg,#3b3f47,#5d636e 45%,#2c2f36);position:relative;display:grid;place-items:center}
.whm .phone .frame{width:170px;height:170px;border-radius:18px;position:relative;display:grid;place-items:center}
.whm .phone .frame::before{content:"";position:absolute;inset:0;border:4px solid #fff;border-radius:18px;clip-path:polygon(0 0,30% 0,30% 4px,70% 4px,70% 0,100% 0,100% 30%,calc(100% - 4px) 30%,calc(100% - 4px) 70%,100% 70%,100% 100%,70% 100%,70% calc(100% - 4px),30% calc(100% - 4px),30% 100%,0 100%,0 70%,4px 70%,4px 30%,0 30%)}
.whm .phone .lbl{background:#fff;border-radius:6px;padding:8px;transform:rotate(-4deg);box-shadow:0 4px 18px rgba(0,0,0,.4)}
.whm .phone .res{background:#fff;padding:14px 14px 18px;border-radius:18px 18px 0 0;margin-top:-18px;position:relative}
.whm .phone .res b{font-size:15.5px}
.whm .phone .wbar{position:absolute;top:12px;inset-inline:12px;display:flex;justify-content:space-between;color:#fff;font-size:13px;font-weight:700}
.whm .wsteps{margin:0;padding:0;list-style:none;display:grid;gap:8px}
.whm .wsteps li{display:grid;grid-template-columns:28px minmax(0,1fr);gap:10px;align-items:start;font-size:14px;line-height:1.6}
.whm .wsteps li i{font-style:normal;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;background:var(--soft);font-weight:800;font-size:13px}
.whm .wsteps li i.ok{background:#dcf3e4;color:var(--green)}
.whm .wcap{font-size:12.5px;color:var(--ink2);margin:6px 0 0;text-align:center}
.whm .note-no{direction:ltr;unicode-bidi:isolate;font-weight:800;font-variant-numeric:tabular-nums}
.whm bdi.l{direction:ltr;unicode-bidi:isolate}
.whm .hide-phone{}
.whm .tap-note{display:none;font-size:12.5px;color:var(--ink2);margin-top:6px}
.whm .only-phone{display:none}
.whm .bigq{font-size:30px;font-weight:900;line-height:1}
.whm .gap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}
.whm .gap div{border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center}
.whm .gap div b{display:block;font-size:20px}
.whm .gap .good b{color:var(--green)}.whm .gap .spoil b{color:var(--amber)}.whm .gap .miss b{color:var(--red)}
.whm .choice{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;margin-top:10px}
.whm .choice div{border:1px solid var(--line);border-radius:12px;padding:12px;font-size:13.5px;line-height:1.6}
.whm .choice div.on{border:2px solid var(--ink);background:#fbfcff}
.whm .choice b{display:block;font-size:14.5px}
.whm .ok-btn{border-color:#a9dcbc!important;color:#0f5c2e!important;background:#f3fbf6!important}
.whm .no-btn{border-color:#f0b8b1!important;color:#9b1c12!important;background:#fff7f6!important}

@media (max-width:1100px){
 .whm .wnums{grid-template-columns:repeat(2,minmax(0,1fr))}
 .whm .g2,.whm .g2.even,.whm .g3{grid-template-columns:minmax(0,1fr)}
}
@media (max-width:700px){
 .whm .parts{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;margin-inline:-16px;padding-inline:16px}
 .whm .part{flex:none}
 .whm .wnums,.whm .wnums.four{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
 .whm .wnum{padding:10px 12px}.whm .wnum b{font-size:18px}
 .whm .wcard{padding:12px}
 .whm .fg,.whm .fg.two{grid-template-columns:minmax(0,1fr)}
 .whm .wrow{grid-template-columns:auto minmax(0,1fr);padding:10px 12px}
 .whm .wrow>.wacts,.whm .wrow>.q{grid-column:1/-1;justify-content:flex-start;text-align:start}
 .whm .wrow>.wacts .btn{flex:1}
 .whm .hide-phone{display:none!important}
 .whm .only-phone{display:block}
 .whm table.wt.stack thead{display:none}
 .whm table.wt.stack,.whm table.wt.stack tbody,.whm table.wt.stack tr,.whm table.wt.stack td{display:block;width:100%}
 .whm table.wt.stack tr{border:1px solid var(--line);border-radius:12px;margin-bottom:8px;padding:6px 10px}
 .whm table.wt.stack td{border:0;padding:4px 0;display:flex;justify-content:space-between;gap:10px;text-align:start}
 .whm table.wt.stack td[data-l]::before{content:attr(data-l);color:var(--ink2);font-size:12.5px;font-weight:700}
 .whm table.wt.stack td.n{text-align:end}
 .whm table.wt.stack tfoot{display:block}
 .whm table.wt.stack tfoot tr{display:flex;justify-content:space-between}
 .whm table.vg{border-spacing:3px;margin:0 -3px}
 .whm table.vg td{padding:4px 0;border-radius:8px}
 .whm table.vg td b{font-size:15px}
 .whm table.vg td small{display:none}
 .whm table.vg td.po b{font-size:10.5px}
 .whm .tap-note{display:block}
 .whm table.vg th{font-size:11.5px}
 .whm .paper{padding:14px}
 .whm .sheet{grid-template-columns:minmax(0,1fr);padding:10px}
 .whm .phone{width:100%;border-width:0;border-radius:14px}
 .whm .choice,.whm .gap{grid-template-columns:repeat(2,minmax(0,1fr))}
 .whm .choice{grid-template-columns:minmax(0,1fr)}
 .whm .pcard{grid-template-columns:48px minmax(0,1fr)}
 .whm .pcard .wthumb{width:48px;height:48px;font-size:20px}
 .whm .pcard>.wacts{grid-column:1/-1}
 .whm .pcard>.wacts .btn{flex:1}
}
`;
