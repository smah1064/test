# G's frames, all of them (my server on port 4497 from the read-only live copy; never anyone else's PID)
set -e; R=/tmp/claude-0/s/648517087483/scratchpad/remake; M=/home/user/test/docs/uiux/work/2026-12-05-remake-which-pieces/mock
bash $R/g/serve.sh $R/g-data;      cd $R/../live && node $M/g-frames.js r1 r2 r3 r4 r5 r8 r9
bash $R/g/serve.sh $R/g-data-more; cd $R/../live && node $M/g-frames.js r6 r7
