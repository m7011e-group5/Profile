const express = require("express");
const app = express();
const cors = require("cors");
const pool = require("./db.js");
const { auth } = require("./auth.js");

// middleware
app.use(cors());
app.use(express.json());

// CREATE student
app.post("/student", async (req, res) => {
    try {
        console.log("1. POST request received");

        const { display_name } = req.body;
        console.log("2. Received:", display_name);

        const newStudent = await pool.query(
            'INSERT INTO "StudentProfile" (display_name) VALUES ($1) RETURNING *',
            [display_name]
        );

        res.status(201).json(newStudent.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});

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
app.post("/course", async (req, res) => {
    try {
        console.log("1. POST request received");

        const { course_name } = req.body;
        console.log("2. Received:", course_name);

        const newCourse = await pool.query(
            'INSERT INTO "Course" (course_name) VALUES ($1) RETURNING *',
            [course_name]
        );

        res.status(201).json(newCourse.rows[0]);

    } catch (err) {
        console.error(err.message);
        res.status(500).json({ error: "Database error" });
    }
});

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
// GET students joined groups
app.get("/group/me", auth, async (req, res) => {
    try {
        const userId = req.user.id;

        const groups = await pool.query(
            `SELECT "StudyGroup".*
             FROM "StudyGroup"
             JOIN "GroupMember"
             ON "StudyGroup".group_id = "GroupMember".group_id
             WHERE "GroupMember".user_id = $1`,
            [userId]
        );

        res.json(groups.rows);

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



app.listen(5000, () => {
    console.log("server has started on port 5000");
});