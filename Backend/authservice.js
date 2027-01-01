const { auth } = require("./auth.js");

function serviceAuth(req, res, next) {

    auth(req, res, () => {

        if (
            req.user.clientId !== "recommendation-service" ||
            !req.user.roles.includes("recommendation-service")
        ) {
            return res.status(403).json({
                error: "Unauthorized service"
            });
        }

        next();
    });
}

module.exports = { serviceAuth };

