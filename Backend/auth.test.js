const test = require("node:test");
const assert = require("node:assert")

const {auth} = require("./auth.js")

test ("401 respons utan inloggningsbevis", async ()=>{
    const req = {headers:{}};
    const res = {}
    res.status = function (code) { res.code = code; return res; };
    res.json = function(){};
    await auth(req, res, async()=>{});
    assert.strictEqual(res.code, 401);
})