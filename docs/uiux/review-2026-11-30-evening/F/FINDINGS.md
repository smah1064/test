# Reviewer F (30 Nov 2026, 20:30–20:57 UTC): stage 4 — Products list, product editor, Ready designs

Live10 = 94d7f34, local copy; Management (sherif), Catalogue (karim), Finance (sara), Operations (ahmed); computer,
360 px, Pixel 7. Side-by-side sheets: out/sbs-1-products-computer.webp, sbs-2-editor-computer, sbs-3-library-computer,
sbs-4-phone, sbs-5-catalogue, sbs-6-phone-faults. Faults 1 and 2 checked by the UI/UX chat in sbs-6 and zoom-lastchange.

Matches the approved pictures closely: Products toolbar, chips, «ظاهر ٥٠ من ١٢١», «اعرض ٥٠ كمان», one-line rows, «⋯»,
«محتاجة نظرة» chips, the approvals line and tags, pause + «تراجع»; the editor's six groups, the save bar (above the phone
bar), in-page questions for leaving/deleting/discarding/stop selling; Ready designs gallery (5 / 2 a row), toolbar, forms,
chips, product filter, tile «⋯», viewer, undo, select all, «الممسوحة» + «رجّعه»; Catalogue: own menu, no costs, prices
locked, «ابعت للإدارة», sent states; Finance and Operations: no catalogue screens, data refused (403). No page errors, no
sideways scroll.

1. MEDIUM: phone, a product row's «⋯» list opening upwards sits 66 px above its own button, under the previous product's
   «⋯», and doesn't name its product (reads as the menu of the product above). admin-products.css:96 `.pm-menu.is-up
   { bottom: calc(100% - 8px) }` anchored to the whole ~130 px row; toggleMenu admin-products.js:568-583.
   out/pm-menu-bottom.m360.ar.png, sbs-6.
2. MEDIUM: «آخر تعديل: sherif، ٣٠ نوفمبر…»: the login name in Latin; the approved picture says «آخر تعديل: الإدارة، …».
   With personal logins every product will show usernames. `whoName` admin-products.js:377 translates only 'owner'.
   Show the person's display name (e.g. «شريف») or the role. out/zoom-lastchange.png, out/pm-prices.m360.ar.png.
3. LOW: phone tile: «تعديل مستني موافقتك» tag cut off (.rd-pills in .rd-tile, content-visibility:auto). zoom-wait-tag-phone.
4. LOW: Catalogue on phone after sending: status and button on one line, «ابعت للإدارة» wraps; approved: status above a
   full-width button. k-sent2.m360.ar vs product-editor-catalogue-after-sent.m360.
5. LOW: "sent to Management" message: Ready designs uses the generic navy toast with no «طلباتي» (admin-roles.js:182);
   Products has «طلباتي» but navy, approved is dark.
6. LOW: «موقوف مؤقتًا · المخزون خلص»: «·» reads as «٠»; use SEP() (admin-products.js:296).
7. LOW: banner «(تحت في المقاسات)» but the section is in «الطباعة»; «الألوان والمقاسات» chip means sizes (dw.bannerCheck).
8. LOW: «اظهره على الموقع» offered on a product whose measurements aren't checked, then an error saying only Management can
   check them — to Management. Offer to open the check instead.
9. INFO: every row amber «من غير تكاليف» while no costs are entered (data, not code).
10. LOW: «محتاجة نظرة» counts don't follow the search. 11. LOW: phone selection bar 181 px tall, a label wraps.
12. LOW: older toasts stay with live «تراجع», also after switching screens.
13. QUESTION: lantern design tiles show a crop of the name plaque, not the lantern.
Info: browser "leave site?" on reload with unsaved changes (unavoidable); a wrong code comment at admin-products.js:1186.
Not tested: pack-price warning, photo drag order, a full zip upload, size add/delete questions, English on phone,
how an approved request then shows.
