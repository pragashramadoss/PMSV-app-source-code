const fs=require('fs'),zlib=require('zlib');const b=zlib.gunzipSync(fs.readFileSync('test873b-full.cjs.gz')).toString();eval(b);
