const functions = require("firebase-functions");
const admin = require("firebase-admin");

admin.initializeApp();

/**
 * SensorDetectorからのGETリクエストを受け取り、Firestoreにログを記録するHTTP関数です。
 * エンドポイントは "/mydesk/detect" となります。
 */
exports.detect = functions.https.onRequest(async (req, res) => {
  // 'export const detect' を 'exports.detect' に変更します
  // 1. GETリクエストであるかを確認します
  if (req.method !== "GET") {
    functions.logger.warn("Received non-GET request", {method: req.method});
    res.status(405).send("Method Not Allowed");
    return;
  }

  // 2. リクエストヘッダーのUser-Agentを確認します
  const userAgent = req.headers["user-agent"];
  const expectedUserAgent = "SensorDetector/1.0 (Arduino UNO)";

  if (userAgent !== expectedUserAgent) {
    functions.logger.warn(
        "Invalid User-Agent detected",
        {userAgent: userAgent},
    );
    res.status(403).send("Forbidden: Invalid Request");
    return;
  }

  try {
    // 3. 現在の日付と時刻を取得し、Firestoreのパスを構築します
    const now = new Date();
    // 日付部分 (YYYY-MM-DD)
    const datePath = now.toISOString().slice(0, 10);
    // 時刻部分 (HH-MM-SS_milliseconds)
    // 例: 2023-10-27_10-30-00-123Z
    const datetimePath =
      now.toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 23);

    // Firestoreのドキュメントパス
    // /mydesk/{date}/{datetime}
    const docRef =
      admin.firestore().collection("mydesk").doc(datePath)
          .collection("detections").doc(datetimePath);

    // 4. "true"というテキストをFirestoreに記録します
    await docRef.set({
      value: "true",
      // サーバータイムスタンプで正確な時刻を記録
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });

    functions.logger.info("Sensor detection logged successfully!", {
      path: docRef.path,
      userAgent: userAgent,
      timestamp: now.toISOString(),
    });

    res.status(200).send("Logged successfully");
  } catch (error) {
    functions.logger.error("Error logging sensor data:", error);
    res.status(500).send("Internal Server Error");
  }
});
