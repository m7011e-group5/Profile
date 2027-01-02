const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db.js");
const { auth } = require("./auth.js");
const { serviceAuth } = require("./authservice.js");
const { connectRabbitMQ, publishEvent } = require("./rabbitmq.js");

// middleware
app.use(cors());
app.use(express.json());


// GET all students
app.get("/student", async (req, res) => {
    try {
        const allStudents = await pool.query(
            'SELECT * FROM "StudentProfile"'
        );

        res.json(allStudents.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});





// CREATE course GET all course

app.get("/course", async (req, res) => {
    try {
        const allStudents = await pool.query(
            'SELECT * FROM "Course"'
        );

        res.json(allStudents.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});









// Returns the signed-in user's profile; creates it on first call
app.get("/me", auth, async (req, res) => {
    try {
        const result = await pool.query(
            `INSERT INTO "StudentProfile" (user_id, display_name)
             VALUES ($1, $2)
             ON CONFLICT (user_id) DO UPDATE SET user_id = EXCLUDED.user_id
             RETURNING *`,
            [req.user.id, req.user.username || "student"]
        );
        res.json({ profile: result.rows[0], roles: req.user.roles });
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});

// GET courses the student has joined
app.get("/student/me/courses", auth, async (req, res) => {
    try {
        const userId = req.user.id;

        const courses = await pool.query(
            `SELECT "Course".course_id, "Course".course_name
             FROM "Course"
             JOIN "StudentCourse"
             ON "Course".course_id = "StudentCourse".course_id
             WHERE "StudentCourse".user_id = $1`,
            [userId]
        );

        res.json(courses.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});

app.get("/student/me/available-courses", auth, async (req, res) => {
    try {
        const userId = req.user.id;

        const courses = await pool.query(
            `SELECT course_id, course_name
             FROM "Course"
             WHERE course_id NOT IN (
                 SELECT course_id
                 FROM "StudentCourse"
                 WHERE user_id = $1
             )`,
            [userId]
        );

        res.json(courses.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});

app.patch("/student/me/courses/:courseId/preferences",
    auth, async (req, res) => {

    try {
        const userId = req.user.id;
        const courseId = Number(req.params.courseId);

        const {
            study_style,
            study_location,
            study_goal
        } = req.body;

        // Validate preferences
        if (
            !Number.isInteger(courseId) ||
            !["practical", "discussion", "individual"].includes(study_style) ||
            !["campus", "online", "hybrid"].includes(study_location) ||
            !["pass", "high_grade", "understanding"].includes(study_goal)
        ) {
            return res.status(400).json({
                error: "Invalid preferences or course ID"
            });
        }

        // Update the student's preferences
        const result = await pool.query(
            `UPDATE "StudentCourse"
             SET study_style = $1,
                 study_location = $2,
                 study_goal = $3
             WHERE user_id = $4
             AND course_id = $5
             RETURNING *`,
            [
                study_style,
                study_location,
                study_goal,
                userId,
                courseId
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Course enrollment not found"
            });
        }
        await publishEvent({
            type: "preferences_updated",
            user_id: userId,
            course_id: courseId,
            study_style: result.rows[0].study_style,
            study_location: result.rows[0].study_location,
            study_goal: result.rows[0].study_goal
        });
        

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({
            error: "Database error"
        });
    }
});

// GET all students' preferences for a specific course
app.get("/internal/students/course/:courseId",
    serviceAuth, async (req, res) => {

    try {
        const courseId = Number(req.params.courseId);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                error: "Invalid course ID"
            });
        }

        const result = await pool.query(`
            SELECT user_id,
                   course_id,
                   study_style,
                   study_location,
                   study_goal
            FROM "StudentCourse"
            WHERE course_id = $1
        `, [courseId]);

        res.json(result.rows);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({
            error: "Database error"
        });
    }
});
// GET student preferences for a specific course
app.get("/internal/students/:userId/preferences",
    serviceAuth, async (req, res) => {

    try {

        const userId = req.params.userId;
        const courseId = Number(req.query.course_id);

        if (!Number.isInteger(courseId) || courseId <= 0) {
            return res.status(400).json({
                error: "Invalid course ID"
            });
        }

        const result = await pool.query(`
            SELECT user_id,
                   course_id,
                   study_style,
                   study_location,
                   study_goal
            FROM "StudentCourse"
            WHERE user_id = $1
            AND course_id = $2
        `, [userId, courseId]);

        if (result.rowCount === 0) {
            return res.status(404).json({
                error: "Student preferences not found"
            });
        }

        res.json(result.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({
            error: "Database error"
        });
    }
});

// POST

app.post("/student/me/courses", auth, async function(req, res) {
    const courseId = req.body.course_id;
    const result = await pool.query(
            `INSERT INTO "StudentCourse" (user_id, course_id)
             VALUES ($1, $2)
             ON CONFLICT (user_id, course_id) DO NOTHING`,
            [req.user.id, courseId]
        );
    res.status(201).json({respons:"went okay!"});
})



app.listen(5000, async () => {
    console.log("server has started on port 5000");

    try {
        await connectRabbitMQ();
    } catch (err) {
        console.error("profile-rabbitmq connection failed:", err.message);
    }
});