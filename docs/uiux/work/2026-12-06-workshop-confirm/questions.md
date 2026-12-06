# Questions for Management (#353), numbered from 37

Short answers are enough: "yes" or the letter. My pick is first.

**37. When does the working day end, and which days count?**
My pick: it ends at 6 pm Cairo time, and Friday and Saturday don't count (the same weekend as our delivery days). A job sent after 6 pm, or on a Friday or Saturday, must be confirmed by the end of the next working day, and turns amber the morning after that. OK?
Why: "the same working day" needs an hour, and workshops that are closed on Friday shouldn't be nagged.

**38. What does the workshop's page show?**
My pick: only what they need to make it: product, size and colour, quantity, the files, the agreed day, the order number as a code. No customer name, phone, address or day, and no prices. Yes?
Why: the page needs no account, and the link is sent on WhatsApp, so it can be forwarded.

**39. When a workshop taps «جاهزة للاستلام», does our own receiving change?**
My pick: no. Our team still marks «رجعت» and does the check as today. The tap only tells Operations "go and collect it", and the job stops counting as late. Yes?
Why: the check must stay ours, and the owner's rule is that we always check before packing.

**40. What does «مش هنلحق» ask of them?**
A) one tap only, or B) one tap, then a short list of reasons and, if they want, the earliest day they could make it. My pick: B. The day is only information for Management; the agreed day does not move until the team changes it.
Why: Management can't choose another workshop without knowing how late they would be.

**41. Several jobs sent in one message: one page for the message, or one page per job?**
A) one page listing every job, each with its own three buttons plus «استلمنا كله», or B) a separate link for every job. My pick: A.
Why: workshops get one WhatsApp message and read one page; ten links in one message is a mess on a small phone.

**42. How is Management alerted?**
A) red on «اليوم» and the job card only, or B) the same, plus an e-mail to Management (the site already sends e-mails, no new service), once per job. My pick: B. Nothing is sent to WhatsApp by itself (it can't without a paid service).
Why: you may not open «اليوم» all day, and a late job costs a customer's day.

**43. How long does a workshop's link work, and what if it is forwarded?**
My pick: it works until the job is back with us, then it only says "done, thank you". Anyone who has the link can tap, so the page never shows personal data or prices, can never move the agreed day, and every tap is logged with the time. If a job moves to another workshop, the old link stops. Yes?
Why: it is the same trust as the file links they already get, with less to lose.

**44. When we asked for a sample, may the workshop upload the first piece's photo on the same page?**
My pick: yes, only for jobs marked «محتاج عينة». Our team still looks at it and says fine or not, as today.
Why: today the photo comes on WhatsApp and a team member has to save it by hand.

**45. When does amber turn red if there is still no answer?**
My pick: after one more working day, at 10 am of the second working morning. Red also when the agreed day is after the customer's day (as the dashboard already says today). OK?
Why: your rule says "still no answer"; this gives a number, so nobody has to guess.

## Decided by the design, not asked
- The three buttons are the existing steps: «استلمت»/«استلموها», «شغالين», «جاهزة للاستلام». The timeline says "by the workshop" for their taps and "by the team" for ours.
- Their date picker offers only days up to the agreed day, and the server refuses a later one too.
- A tap can be undone by them for 10 minutes; after that only the team can move it back.
- A job that needs a sample keeps today's block: «شغالين» and «جاهزة» stay off until the sample is checked, with the reason in words.
- The page is tiny: text, three big buttons, the files as links, no pictures to load, Arabic first with an English switch, readable at 360 px on slow data.
- A workshop that never opens the link is the same as no answer: amber, then red. The team can still tap for them after a phone call, marked "by the team".
- The amber and red job gets one-tap «ابعت تذكير» on WhatsApp; for an e-mail-only workshop, the same text opens as an e-mail.
- No-news = days with no line in the job's story (send, tap, note, sample), counted in working days; a job already «شغالين» with its agreed day far off shows lower down, not first.
- "Another workshop" suggestion = the product's other makers for the same kind of work (#143), top three, with price, jobs out and on-time %. It only suggests; Management presses «ابعتها لـ…».
- A cancelled order's job: the page says "stop, order cancelled", no buttons.
- Wording: «المطبعة / الورشة» everywhere, never «مورد»; nothing says we print or make in house; nothing about making ahead of an order.
