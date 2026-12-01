// Styles for the new accounting pictures only (everything else is the real dashboard's own CSS: na-*, fin-*, btn).
module.exports = `
#tab-acc .ac-proto{display:inline-block;background:#171a21;color:#fff;border-radius:999px;padding:3px 12px;font-size:12px;font-weight:700;margin:0 0 8px}
#tab-acc .ac-tabs{display:flex;gap:2px;border-bottom:1px solid #e3e6ec;margin:4px 0 14px;overflow-x:auto;scrollbar-width:none}
#tab-acc .ac-tabs a{padding:9px 12px;font-weight:700;font-size:14px;color:#5b6272;border-bottom:3px solid transparent;white-space:nowrap;display:inline-flex;align-items:center;gap:6px}
#tab-acc .ac-tabs a.on{color:#171a21;border-color:#ca3d1a}
#tab-acc .ac-tabs a .na-tag{font-size:11.5px;padding:0 7px}
#tab-acc .ac-mgmt{font-size:11px;font-weight:700;color:#6b4a00;background:#fff1c2;border-radius:999px;padding:0 7px}
#tab-acc .ac-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;margin-bottom:14px;align-items:start}
#tab-acc .ac-grid2.wide{grid-template-columns:minmax(0,1.35fr) minmax(0,1fr)}
#tab-acc .ac-grid3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-bottom:14px;align-items:start}
#tab-acc .na-card{margin-bottom:14px;min-width:0}
#tab-acc .ac-grid2>.na-card,#tab-acc .ac-grid3>.na-card{margin-bottom:0}
#tab-acc .na-h2 small{display:block;font-size:13px;font-weight:400;color:#4a5160;margin-top:2px}
#tab-acc .ac-head{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center;justify-content:space-between;margin-bottom:10px}
#tab-acc .ac-head .na-h2{margin:0}
#tab-acc .ac-acts{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
#tab-acc .ac-acts .btn{min-height:40px;display:inline-flex;align-items:center;gap:6px}
#tab-acc .muted{color:#4a5160}
#tab-acc .small{font-size:13.5px}
#tab-acc .na-nums{margin-bottom:14px}
#tab-acc .na-num small{display:block;color:#4a5160;font-size:12.5px;margin-top:2px}
#tab-acc .na-num.warn b{color:#8a5a00}#tab-acc .na-num.bad b{color:#b42318}#tab-acc .na-num.good b{color:#0f5c2e}
#tab-acc .na-num.box{border-style:dashed;background:#fbfcff}
#tab-acc .na-num.box .na-tag{font-size:11.5px;margin-bottom:4px}
#tab-acc .ac-places{grid-template-columns:repeat(4,minmax(0,1fr))}
#tab-acc .ac-sum{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;margin:0 0 10px;color:#4a5160;font-size:15px}
#tab-acc .ac-sum b{font-size:22px;color:#171a21}
#tab-acc .fin-table td,#tab-acc .fin-table th{padding:9px 10px}
#tab-acc .fin-table td.n,#tab-acc .fin-table th.n{text-align:end;white-space:nowrap}
#tab-acc .fin-table td small{display:block;color:#4a5160;font-size:12.5px}
#tab-acc .fin-table tfoot td{font-weight:800;border-top:2px solid #171a21;border-bottom:0;background:#f6f7f9}
#tab-acc .fin-table tr.on td{background:#fff8e6}
#tab-acc .fin-table tr.rej td{background:#fdf3f2}
#tab-acc .ac-th{display:inline-flex;gap:4px;vertical-align:middle}
#tab-acc .ph{position:relative;display:inline-block;width:34px;height:42px;border-radius:5px;border:1px solid #cfd4dc;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.08)}
#tab-acc .ph::before{content:"";position:absolute;inset:6px 5px auto 5px;height:22px;background:repeating-linear-gradient(#fff 0 3px,#c9ced8 3px 4px)}
#tab-acc .ph::after{content:"";position:absolute;inset:auto 5px 5px auto;width:12px;height:4px;background:#171a21;border-radius:2px}
#tab-acc .ph.chq{width:52px;height:34px;background:#eef6f1;border-color:#a9cdb7}
#tab-acc .ph.chq::before{inset:5px 5px auto 5px;height:14px;background:repeating-linear-gradient(#eef6f1 0 4px,#9ab8a6 4px 5px)}
#tab-acc .ph.big{width:96px;height:120px}
#tab-acc .ph.big::before{inset:14px 12px auto 12px;height:64px}
#tab-acc .ph.big::after{width:26px;height:8px;inset:auto 12px 12px auto}
#tab-acc .ph-cap{display:block;text-align:center;font-size:12px;color:#4a5160;margin-top:4px}
#tab-acc .ph-add{display:inline-grid;place-items:center;width:96px;height:120px;border:1px dashed #c9ced8;border-radius:8px;color:#4a5160;font-size:13px;font-weight:700;background:#fafbfc;text-align:center;line-height:1.5}
#tab-acc .ok-btn{border-color:#a9dcbc;color:#0f5c2e;background:#f3fbf6}
#tab-acc .no-btn{border-color:#f0b8b1;color:#9b1c12;background:#fff7f6}
#tab-acc .ac-row-acts{display:flex;gap:6px;justify-content:flex-end;flex-wrap:nowrap}
#tab-acc .ac-row-acts .btn{min-height:36px;white-space:nowrap}
#tab-acc .ac-rule{display:flex;flex-wrap:wrap;gap:6px 10px;align-items:center;background:#f6f7f9;border:1px solid #e3e6ec;border-radius:12px;padding:8px 12px;font-size:13.5px;color:#4a5160;margin-bottom:14px}
#tab-acc .ac-rule b{color:#171a21}
#tab-acc .ac-rule .link-btn,#tab-acc .ac-link{color:#ca3d1a;font-weight:700;text-decoration:underline;text-underline-offset:3px}
#tab-acc .ac-boxhead{display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;margin-bottom:12px}
#tab-acc .ac-boxhead h2{margin:0;font-size:20px}
#tab-acc .ac-mini{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin-bottom:12px}
#tab-acc .ac-mini div{background:#f6f7f9;border-radius:12px;padding:10px 12px}
#tab-acc .ac-mini b{display:block;font-size:18px}
#tab-acc .ac-mini span{font-size:12.5px;color:#4a5160}
#tab-acc .ac-mini .bad b{color:#b42318}#tab-acc .ac-mini .warn b{color:#8a5a00}
#tab-acc .ac-refill{display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;border:1px solid #a9dcbc;background:#eaf7ef;border-radius:12px;padding:10px 14px;margin-bottom:12px}
#tab-acc .ac-refill .btn{min-height:44px}
#tab-acc .ac-refill span{font-size:13.5px;color:#0f5c2e}
#tab-acc .ac-list .na-row{grid-template-columns:auto minmax(0,1fr) auto}
#tab-acc .ac-list .na-row .na-acts .btn{min-height:40px}
#tab-acc .ac-ico{width:38px;height:38px;border-radius:10px;display:grid;place-items:center;background:#f1f3f6;font-size:18px}
#tab-acc .ac-ico.amber{background:#fff1c2}#tab-acc .ac-ico.red{background:#fde4e1}#tab-acc .ac-ico.green{background:#dcf3e4}#tab-acc .ac-ico.blue{background:#e7ecff}
#tab-acc .ac-menu{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}
#tab-acc .ac-menu a{display:grid;gap:4px;align-content:start;background:#fff;border:1px solid #e3e6ec;border-radius:14px;padding:14px;color:inherit;min-height:112px}
#tab-acc .ac-menu a b{font-size:15.5px;display:flex;gap:8px;align-items:center}
#tab-acc .ac-menu a span{font-size:13px;color:#4a5160;line-height:1.6}
#tab-acc .ac-menu a em{font-style:normal;font-size:13px;font-weight:700;color:#171a21;margin-top:auto}
#tab-acc .ac-menu a.dash{border-style:dashed;background:transparent}
#tab-acc .ac-st{width:100%;border-collapse:collapse;font-size:14.5px}
#tab-acc .ac-st td{padding:7px 4px;border-bottom:1px solid #eef0f4}
#tab-acc .ac-st td:last-child{text-align:end;white-space:nowrap;font-variant-numeric:tabular-nums}
#tab-acc .ac-st td.in{padding-inline-start:22px;color:#2b3140}
#tab-acc .ac-st tr.h td{font-weight:800;padding-top:12px;color:#171a21;border-bottom:1px solid #d5d9e1}
#tab-acc .ac-st tr.t td{font-weight:800;background:#f6f7f9}
#tab-acc .ac-st tr.big td{font-weight:800;font-size:17px;border-top:2px solid #171a21;border-bottom:0;background:#f6f7f9}
#tab-acc .ac-st tr.g td:last-child{color:#0f5c2e}
#tab-acc .ac-st .lnk{text-decoration:underline;text-decoration-color:#c9ced8;text-underline-offset:3px}
#tab-acc .ac-st .neg{color:#9b1c12}
#tab-acc .ac-flow{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:6px 0 10px}
#tab-acc .ac-flow .arrow{color:#9aa0ab;font-weight:800}
#tab-acc .ac-flow .na-tag.cur{outline:2px solid #171a21;outline-offset:1px}
#tab-acc .ac-flow .na-tag.off{background:#fff;border:1px dashed #c9ced8;color:#7b8394}
#tab-acc .voucher{border:2px solid #171a21;border-radius:12px;padding:16px 18px;background:#fff;font-size:14.5px;line-height:2}
#tab-acc .voucher .vb{display:flex;justify-content:space-between;align-items:center;font-size:13px;color:#4a5160;margin-bottom:4px}
#tab-acc .voucher .vb b{font-size:18px;color:#171a21;letter-spacing:.5px}
#tab-acc .voucher .vh{display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed #c8ccd4;padding-bottom:8px;margin-bottom:8px}
#tab-acc .voucher .vh b.t{font-size:18px}
#tab-acc .voucher .amt{display:inline-block;border:1.5px solid #171a21;border-radius:8px;padding:0 10px;font-weight:800}
#tab-acc .voucher .sig{display:flex;justify-content:space-between;gap:12px;margin-top:20px;font-size:13px;color:#4a5160}
#tab-acc .voucher .sig span{flex:1;border-top:1px solid #9aa0ab;padding-top:4px;text-align:center;line-height:1.6}
#tab-acc .entry{width:100%;border-collapse:collapse;font-size:13.5px;margin-top:6px}
#tab-acc .entry th{font-size:12.5px;color:#4a5160;text-align:start;padding:6px 8px;border-bottom:1px solid #e3e6ec}
#tab-acc .entry td{padding:7px 8px;border-bottom:1px solid #f0f1f4}
#tab-acc .entry td.n{text-align:end;white-space:nowrap}
#tab-acc .cheque{position:relative;border:1px solid #9ab8a6;border-radius:10px;background:linear-gradient(135deg,#f2f8f4,#e6f1ea);padding:12px 14px;font-size:13px;color:#24402f;min-height:150px}
#tab-acc .cheque .l1{display:flex;justify-content:space-between;font-weight:700}
#tab-acc .cheque .line{border-bottom:1px solid #9ab8a6;padding:6px 0 2px;margin-top:4px}
#tab-acc .cheque .amtbox{position:absolute;inset-inline-end:14px;top:40px;border:1.5px solid #24402f;border-radius:6px;padding:2px 10px;font-weight:800;background:#fff}
#tab-acc .cheque{padding-bottom:34px}
#tab-acc .cheque .mic{position:absolute;bottom:8px;inset-inline-end:14px;direction:ltr;font-family:monospace;letter-spacing:2px;font-size:12px;color:#3d5a48}
#tab-acc .cheque .sgn{position:absolute;inset-inline-end:24px;bottom:28px;font-family:cursive;font-size:18px;color:#1f3a8a;transform:rotate(-6deg)}
#tab-acc .cheque.back{background:#f6f8f7}
#tab-acc .cheque.back .stamp{position:absolute;inset-inline-start:24px;top:34px;border:2px solid #9b1c12;color:#9b1c12;border-radius:8px;padding:4px 10px;font-weight:800;transform:rotate(-8deg);font-size:13px;opacity:.85}
#tab-acc .ac-cap{font-size:12.5px;color:#4a5160;text-align:center;margin-top:4px}
#tab-acc .ac-danger{border:2px solid #f0b8b1;background:#fffafa}
#tab-acc .ac-danger h2{color:#9b1c12}
#tab-acc .ac-steps{margin:8px 0;padding:0;list-style:none;display:grid;gap:8px}
#tab-acc .ac-steps li{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.7}
#tab-acc .ac-steps li i{flex:none;font-style:normal;width:26px;height:26px;border-radius:50%;background:#171a21;color:#fff;display:grid;place-items:center;font-size:13px;font-weight:800;margin-top:1px}
#tab-acc .ac-steps li i.ok{background:#1f9d55}
#tab-acc .btn-red{background:#b42318;border-color:#b42318;color:#fff}
#tab-acc .btn-red[disabled]{opacity:.45}
#tab-acc .ac-in{display:flex;align-items:center;min-height:44px;border:1px solid #e3e6ec;border-radius:10px;padding:0 12px;background:#fff;font-size:15px}
#tab-acc .ac-in.ro{background:#f6f7f9;border-style:dashed;color:#4a5160}
#tab-acc .ac-in.focus{border-color:#171a21;box-shadow:0 0 0 2px #e3e6ec}
#tab-acc .ac-in.area{min-height:72px;align-items:flex-start;padding-top:10px;line-height:1.7}
#tab-acc .ac-in .u{margin-inline-start:auto;color:#7b8394;font-size:13px}
#tab-acc .ac-f{display:grid;gap:4px;font-size:14px;font-weight:700}
#tab-acc .ac-f .hint{font-weight:400;color:#4a5160;font-size:12.5px}
#tab-acc .ac-fgrid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px 12px}
#tab-acc .ac-fgrid.two{grid-template-columns:repeat(2,minmax(0,1fr))}
#tab-acc .ac-fgrid.three{grid-template-columns:repeat(3,minmax(0,1fr))}
#tab-acc .ac-sec{border-top:1px solid #e3e6ec;padding-top:12px;margin-top:12px}
#tab-acc .ac-sec h3{margin:0 0 8px;font-size:15px;display:flex;gap:8px;align-items:center;flex-wrap:wrap}
#tab-acc .ac-sec h3 small{font-weight:400;color:#4a5160;font-size:12.5px}
#tab-acc .ac-balance{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center;margin-top:14px;padding:10px 14px;border-radius:12px;background:#eaf7ef;border:1px solid #a9dcbc;color:#0f5c2e;font-weight:700;font-size:14px}
#tab-acc .ac-cats{display:flex;flex-wrap:wrap;gap:6px}
#tab-acc .ac-cat{display:inline-flex;align-items:center;gap:6px;border:1px solid #e3e6ec;border-radius:999px;padding:4px 6px 4px 12px;font-size:13.5px;font-weight:600;background:#fff}
#tab-acc .ac-cat i{font-style:normal;color:#7b8394;font-size:12px;border-radius:50%;width:22px;height:22px;display:grid;place-items:center;background:#f3f4f7}
#tab-acc .ac-cat.rep{background:#fff8e6;border-color:#f1d28a}
#tab-acc .ac-cat.add{border-style:dashed;color:#4a5160;padding:4px 12px}
#tab-acc .ac-partner{display:grid;gap:0}
#tab-acc .ac-partner .top{display:flex;align-items:center;gap:10px;margin-bottom:8px}
#tab-acc .ac-partner .av{width:44px;height:44px;border-radius:50%;background:#fde9e1;color:#ca3d1a;display:grid;place-items:center;font-weight:800;font-size:18px}
#tab-acc .ac-partner .top b{font-size:19px}
#tab-acc .ac-partner .bal{font-size:26px;font-weight:800}
#tab-acc .ac-drill{display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:13.5px}
#tab-acc .ac-drill span.s{background:#f3f4f7;border-radius:8px;padding:3px 10px;font-weight:700}
#tab-acc .ac-drill .arrow{color:#9aa0ab;font-weight:800}
#tab-acc bdi.l{direction:ltr;unicode-bidi:isolate;white-space:nowrap}
#tab-acc .ac-phone .na-chips{flex-wrap:wrap;overflow:visible}
#tab-acc .ac-staffbar{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #e3e6ec;border-radius:14px;padding:10px 12px;margin-bottom:12px;font-size:14px}
#tab-acc .ac-staffbar .av{width:40px;height:40px;border-radius:50%;background:#e7ecff;color:#1f3a8a;display:grid;place-items:center;font-weight:800}
#tab-acc .ac-cam{display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;border:1.5px dashed #171a21;border-radius:12px;font-weight:800;font-size:15px;background:#fff}
#tab-acc .ac-phone .btn{min-height:48px;font-size:15.5px}
#tab-acc .ac-phone .na-chip{min-height:44px;padding:4px 14px}
#tab-acc .ac-phone .na-card{padding:14px}
#tab-acc .ac-slip td{padding:9px 4px}

#tab-acc .ac-rows{display:grid;gap:8px;margin:4px 0 16px;padding-bottom:14px;border-bottom:1px solid #e3e6ec}
#tab-acc .ac-prow{display:grid;grid-template-columns:128px minmax(0,1fr);gap:10px;align-items:center}
#tab-acc .ac-plabel{font-size:12.5px;font-weight:700;color:#7b8394;display:flex;gap:6px;align-items:center}
#tab-acc .ac-plabel .na-tag{font-size:11px;padding:0 7px}
#tab-acc .acc-part{display:inline-flex;align-items:center;gap:6px}
#tab-acc .acc-part .na-tag{font-size:11.5px;padding:0 7px}
#tab-acc .ac-req{border:1.5px solid #f1d28a;background:#fffaf0;border-radius:12px;padding:12px 14px;margin-bottom:12px}
#tab-acc .ac-choice{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#tab-acc .ac-choice label{display:flex;gap:10px;align-items:flex-start;border:1px solid #e3e6ec;border-radius:10px;padding:10px 12px;background:#fff;font-size:14px;min-height:44px}
#tab-acc .ac-choice label.on{border:2px solid #171a21}
#tab-acc .ac-choice label i{flex:none;width:20px;height:20px;border-radius:50%;border:2px solid #9aa0ab;margin-top:3px}
#tab-acc .ac-choice label.on i{border:6px solid #171a21}
#tab-acc .ac-choice small{display:block;color:#4a5160;font-size:12.5px;line-height:1.7;margin-top:2px}
#tab-acc .ac-wipe{border-radius:12px;padding:10px 14px;border:1px solid}
#tab-acc .ac-wipe.bad{background:#fff4f2;border-color:#f0b8b1}
#tab-acc .ac-wipe.ok{background:#eaf7ef;border-color:#a9dcbc}
#tab-acc .ac-wipe h3{margin:0 0 6px;font-size:14.5px}
#tab-acc .ac-wipe.bad h3{color:#9b1c12}#tab-acc .ac-wipe.ok h3{color:#0f5c2e}
#tab-acc .ac-wipe ul{margin:0;padding-inline-start:18px;font-size:13.5px;line-height:1.9}
#tab-acc .ac-wa{white-space:normal;min-height:40px;max-width:150px;line-height:1.35;text-align:center}
#tab-acc .fin-table td.n small{white-space:normal}
#tab-acc .ac-pay td{padding:9px 6px}
#tab-acc .ac-wa2{min-height:32px;margin-top:4px;white-space:nowrap}
#tab-acc .fin-table td .btn + small{margin-top:2px}
@media (max-width:700px){
 #tab-acc .ac-grid2,#tab-acc .ac-grid2.wide,#tab-acc .ac-grid3{grid-template-columns:minmax(0,1fr)}
 #tab-acc .ac-mini{grid-template-columns:repeat(2,minmax(0,1fr))}
 #tab-acc .na-nums{grid-template-columns:repeat(2,minmax(0,1fr))}
 #tab-acc .na-num{padding:12px}
 #tab-acc .na-num b{font-size:19px}
}
`;
