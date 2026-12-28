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

test ("401 respons med felaktigt inloggningsbevis", async ()=>{
    const req = {headers:{authorization:"Bearer abc"}};
    const res = {}
    res.status = function (code) { res.code = code; return res; };
    res.json = function(){};
    await auth(req, res, async()=>{});
    assert.strictEqual(res.code, 400);
})