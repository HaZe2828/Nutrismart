<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Konfigurasi Koneksi ke Database MySQL
$host = "localhost";
$user = "root";
$pass = "";
$db   = "nutrismart_db"; // Nama database NutriSmart

$conn = @new mysqli($host, $user, $pass, $db);

// Jika database belum ada, coba buat database dan tabel otomatis
if ($conn->connect_error) {
    // Coba konek tanpa memilih database untuk membuat database
    $conn_root = @new mysqli($host, $user, $pass);
    if (!$conn_root->connect_error) {
        $conn_root->query("CREATE DATABASE IF NOT EXISTS $db");
        $conn = new mysqli($host, $user, $pass, $db);
    }
}

if ($conn && !$conn->connect_error) {
    // Buat tabel jika belum ada
    $conn->query("CREATE TABLE IF NOT EXISTS bahan_makanan (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nama_bahan VARCHAR(255) NOT NULL,
        porsi VARCHAR(100) DEFAULT '1 porsi',
        energi FLOAT DEFAULT 0,
        lemak FLOAT DEFAULT 0,
        karbo FLOAT DEFAULT 0,
        protein FLOAT DEFAULT 0,
        golongan VARCHAR(100) DEFAULT 'Umum',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )");
}

// ENDPOINT 1: POST - Tambah Makanan / Minuman Baru ke Database
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input) {
        $input = $_POST;
    }

    $nama = trim($input['name'] ?? $input['nama_bahan'] ?? '');
    $porsi = trim($input['portion'] ?? $input['porsi'] ?? '1 porsi (100g)');
    $energi = floatval($input['calories'] ?? $input['energi'] ?? 0);
    $lemak = floatval($input['lemak'] ?? 0);
    $karbo = floatval($input['carbs'] ?? $input['karbo'] ?? 0);
    $protein = floatval($input['protein'] ?? 0);
    $golongan = trim($input['golongan'] ?? 'Umum');

    if (empty($nama)) {
        echo json_encode(['status' => 'error', 'message' => 'Nama makanan tidak boleh kosong.']);
        exit();
    }

    if ($conn && !$conn->connect_error) {
        $stmt = $conn->prepare("INSERT INTO bahan_makanan (nama_bahan, porsi, energi, lemak, karbo, protein, golongan) VALUES (?, ?, ?, ?, ?, ?, ?)");
        $stmt->bind_param("ssdddds", $nama, $porsi, $energi, $lemak, $karbo, $protein, $golongan);
        
        if ($stmt->execute()) {
            echo json_encode([
                'status' => 'success',
                'message' => 'Makanan/minuman berhasil disimpan ke database MySQL.',
                'data' => [
                    'id' => $conn->insert_id,
                    'name' => $nama,
                    'portion' => $porsi,
                    'calories' => $energi,
                    'lemak' => $lemak,
                    'carbs' => $karbo,
                    'protein' => $protein,
                    'golongan' => $golongan
                ]
            ]);
        } else {
            echo json_encode(['status' => 'error', 'message' => 'Gagal menyimpan ke MySQL: ' . $stmt->error]);
        }
    } else {
        // Mode standalone / tanpa MySQL (akan disimpan via frontend LocalStorage)
        echo json_encode([
            'status' => 'warning',
            'message' => 'Koneksi MySQL offline, data tersimpan secara lokal di browser (LocalStorage).',
            'data' => [
                'name' => $nama,
                'portion' => $porsi,
                'calories' => $energi,
                'lemak' => $lemak,
                'carbs' => $karbo,
                'protein' => $protein,
                'golongan' => $golongan
            ]
        ]);
    }
    exit();
}

// ENDPOINT 2: GET - Pencarian Bahan Makanan
$keyword = trim($_GET['q'] ?? '');

$data = [];
if ($conn && !$conn->connect_error) {
    if (!empty($keyword)) {
        $sql = "SELECT nama_bahan as name, porsi as portion, energi as calories, lemak, karbo as carbs, protein, golongan FROM bahan_makanan WHERE nama_bahan LIKE ? ORDER BY nama_bahan ASC LIMIT 50";
        $stmt = $conn->prepare($sql);
        $like = "%" . $keyword . "%";
        $stmt->bind_param("s", $like);
        $stmt->execute();
        $result = $stmt->get_result();
    } else {
        $sql = "SELECT nama_bahan as name, porsi as portion, energi as calories, lemak, karbo as carbs, protein, golongan FROM bahan_makanan ORDER BY id DESC LIMIT 50";
        $result = $conn->query($sql);
    }

    if ($result) {
        while ($row = $result->fetch_assoc()) {
            $data[] = [
                'name' => $row['name'],
                'portion' => $row['portion'] ?? '1 porsi (100g)',
                'calories' => floatval($row['calories']),
                'lemak' => floatval($row['lemak']),
                'carbs' => floatval($row['carbs']),
                'protein' => floatval($row['protein']),
                'golongan' => $row['golongan'] ?? 'Umum'
            ];
        }
    }
}

echo json_encode($data);
?>