const ISSUER = "https://keycloak.group-5-m7011e-ltu.se/realms/studygroupfinder";
const AUDIENCE = "sgf-api";

let joseP;
const loadJose = () => (joseP ??= import("jose"));
let jwks;

async function auth(req, res, next) {
  const h = req.headers.authorization || "";
  if (!h.startsWith("Bearer ")) return res.status(401).json({ error: "missing token" });
  try {
    const { createRemoteJWKSet, jwtVerify } = await loadJose();
    jwks ??= createRemoteJWKSet(new URL(`${ISSUER}/protocol/openid-connect/certs`));
    const { payload } = await jwtVerify(h.slice(7), jwks, { issuer: ISSUER, audience: AUDIENCE });
    req.user = {
      id: payload.sub,
      username: payload.preferred_username,
      clientId: payload.azp,
      roles: payload.realm_access?.roles ?? [],
    };
    next();
  } catch {
    res.status(401).json({ error: "invalid token" });
  }
}

const requireRole = (role) => (req, res, next) =>
  req.user.roles.includes(role) ? next() : res.status(403).json({ error: `requires role ${role}` });

module.exports = { auth, requireRole };