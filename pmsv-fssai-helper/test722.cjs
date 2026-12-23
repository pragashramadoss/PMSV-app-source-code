const fs=require('fs'),zlib=require('zlib');
const source=zlib.gunzipSync(fs.readFileSync('test722-full.cjs.gz')).toString('utf8');
new Function('require','__dirname','__filename',source)(require,__dirname,__filename);
