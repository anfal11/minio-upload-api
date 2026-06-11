const express = require("express");
const Minio = require("minio");
const multer = require("multer");
const fs = require("fs");

const app = express();
const upload = multer({ dest: "uploads/" });

// ENV CONFIG
const bucket = process.env.BUCKET_NAME || "uploads";

const minioClient = new Minio.Client({
  endPoint: process.env.MINIO_ENDPOINT,
  port: parseInt(process.env.MINIO_PORT),
  useSSL: false,
  accessKey: process.env.MINIO_ACCESS_KEY,
  secretKey: process.env.MINIO_SECRET_KEY
});

// bucket auto-create
minioClient.bucketExists(bucket, (err, exists) => {
  if (err) {
    console.log("Bucket check error:", err);
    return;
  }

  if (!exists) {
    minioClient.makeBucket(bucket, "us-east-1", (err) => {
      if (err) console.log("Bucket create error:", err);
      else console.log("Bucket created:", bucket);
    });
  }
});

// UPLOAD API
app.post("/upload", upload.single("file"), (req, res) => {
  if (!req.file) {
    return res.status(400).send({ message: "No file uploaded" });
  }

  const file = req.file;

  const metaData = {
    "Content-Type": file.mimetype
  };

  minioClient.fPutObject(
    bucket,
    file.originalname,
    file.path,
    metaData,
    (err, etag) => {
      fs.unlinkSync(file.path);

      if (err) {
        return res.status(500).send({ error: err });
      }

      res.send({
        message: "File uploaded successfully",
        file: file.originalname,
        etag
      });
    }
  );
});

app.listen(3000, () => {
  console.log("Upload API running on port 3000");
});