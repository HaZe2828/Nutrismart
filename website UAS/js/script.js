/**
 * NUTRISMART - INTEGRATED JAVASCRIPT SYSTEM
 * Fitur: 
 * 1. Navigasi Modular & Observer Animasi
 * 2. Kalkulator Kesehatan (BMI & BMR Harris-Benedict)
 * 3. Pemesanan Program Diet & Konsultasi
 * 4. DATABASE DBMP RSCM LENGKAP (Golongan I - VIII: Karbohidrat, Protein Hewani, Nabati, Sayuran, Buah, Susu, Minyak/Lemak, Tanpa Kalori)
 * 5. Input Dinamis "Masukan Makanan atau Minuman Baru" ke Database (LocalStorage + MySQL via API PHP)
 * 6. Daily Nutrition Tracker 1 Hari & Early Warning System (EWS Standar Kemenkes RI)
 */

document.addEventListener("DOMContentLoaded", function() {
    // 1. Core Layout & UI
    loadHeaderAndSetupSticky();
    loadFooter();
    setupFadeInObserver();

    // 2. Health Calculators & Consultation
    setupBmiCalculator();
    setupBmrCalculator(); 
    setupConsultationLogic();

    // 3. Pencarian & Daily Nutrition Tracker EWS
    setupPencarianDanTracker();
});

// ==============================================================================
// 1. UTILITIES (Header, Footer, Observer)
// ==============================================================================

function loadHeaderAndSetupSticky() {
    fetch('header.html')
        .then(res => res.ok ? res.text() : Promise.reject())
        .then(data => {
            const el = document.getElementById('header-placeholder');
            if (el) {
                el.innerHTML = data;
                const header = document.getElementById('main-header');
                if (header) {
                    const offset = header.offsetTop + 50;
                    window.addEventListener('scroll', () => {
                        header.classList.toggle('sticky', window.pageYOffset > offset);
                    });
                }
            }
        })
        .catch(err => console.log('Header load fallback (offline mode):', err));
}

function loadFooter() {
    fetch('footer.html')
        .then(res => res.ok ? res.text() : Promise.reject())
        .then(data => {
            const el = document.getElementById('footer-placeholder');
            if (el) el.innerHTML = data;
        })
        .catch(err => console.log('Footer load fallback (offline mode):', err));
}

function setupFadeInObserver() {
    const observer = new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                setTimeout(() => entry.target.classList.add('visible'), entry.target.dataset.delay || 0);
                obs.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1, rootMargin: "0px 0px -50px 0px" });
    document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
}

// ==============================================================================
// 2. HEALTH CALCULATORS (BMI & BMR)
// ==============================================================================

function setupBmiCalculator() {
    const form = document.getElementById("bmi-form");
    if (!form) return;

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const berat = parseFloat(document.getElementById("berat").value);
        const tinggi = parseFloat(document.getElementById("tinggi").value);
        const gender = document.querySelector('input[name="gender"]:checked')?.value;
        const err = document.getElementById("error-message");
        const res = document.getElementById("hasil-bmi");

        if (!gender || isNaN(berat) || isNaN(tinggi) || berat <= 0 || tinggi <= 0) {
            err.innerHTML = "<p>Harap lengkapi data dengan benar.</p>";
            err.style.display = "block";
            res.style.display = "none";
            return;
        }

        const bmi = berat / ((tinggi / 100) ** 2);
        const data = bmi < 18.5 ? ["Kekurangan Berat Badan", "Konsultasikan dengan ahli gizi untuk peningkatan berat badan.", "status-kurus"] :
                     bmi <= 24.9 ? ["Berat Badan Normal", "Pertahankan pola makan sehat & gizi seimbang!", "status-normal"] :
                     bmi <= 29.9 ? ["Kelebihan Berat Badan", "Pertimbangkan pola makan rendah lemak dan olahraga teratur.", "status-gemuk"] :
                     ["Obesitas", "Segera konsultasikan dengan dokter atau ahli gizi NutriSmart.", "status-obesitas"];

        document.getElementById("nilai-bmi").innerText = bmi.toFixed(1);
        document.getElementById("kategori-bmi").innerText = data[0];
        document.getElementById("saran-bmi").innerText = data[1];
        res.className = `hasil-container ${data[2]}`;
        res.style.display = "flex";
        
        const ideal = (tinggi - 100) - ((gender === 'pria' ? 0.10 : 0.15) * (tinggi - 100));
        document.getElementById("nilai-ideal").innerText = `${ideal.toFixed(1)} kg`;
    });
}

function setupBmrCalculator() {
    const form = document.getElementById('bmr-form');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const w = parseFloat(document.getElementById('weight').value);
        const h = parseFloat(document.getElementById('height').value);
        const a = parseInt(document.getElementById('age').value);
        const g = document.getElementById('gender').value;
        const act = document.getElementById('activity').value;
        const str = document.getElementById('stress').value;

        if (isNaN(w) || isNaN(h) || isNaN(a)) return;

        const bmr = (g === 'male') ? (88.362 + 13.397 * w + 4.799 * h - 5.677 * a) 
                                   : (447.593 + 9.247 * w + 3.098 * h - 4.330 * a);
        
        const actFactors = {'sedentary': 1.2, 'lightly-active': 1.375, 'moderately-active': 1.55, 'very-active': 1.725, 'extra-active': 1.9};
        const strFactors = {'none': 1.0, 'infection_light': 1.1, 'infection_medium': 1.25, 'infection_heavy': 1.4, 'peritonitis': 1.5, 'surgery_minor': 1.15, 'surgery_major': 1.3, 'burn_light': 1.5, 'burn_medium': 1.8, 'burn_heavy': 2.0};
        
        const totalTEE = Math.round(bmr * (actFactors[act] || 1.2) * (strFactors[str] || 1.0));

        document.getElementById('bmr-value').textContent = Math.round(bmr).toLocaleString('id-ID');
        document.getElementById('tdee-value').textContent = totalTEE.toLocaleString('id-ID');
        document.getElementById('hasil-bmr').style.display = 'flex';

        // Simpan perhitungan untuk sinkronisasi ke Tracker Harian
        localStorage.setItem('nutrismart_last_bmr_calc', JSON.stringify({
            gender: g,
            bb: w,
            tb: h,
            usia: a,
            aktivitas: actFactors[act] || 1.2,
            bmr: Math.round(bmr),
            tdee: totalTEE
        }));
    });
}

function setupConsultationLogic() {
    const form = document.getElementById('orderForm');
    if (form) {
        form.addEventListener('change', () => {
            const selected = document.querySelector('input[name="program"]:checked');
            if (selected) {
                const totalDisplay = document.getElementById('displayTotal');
                if (totalDisplay) totalDisplay.innerText = "Rp " + parseInt(selected.value).toLocaleString('id-ID');
            }
        });
    }

    window.redirectToPayment = function() {
        const selected = document.querySelector('input[name="program"]:checked');
        if (!selected) return alert("Pilih program diet terlebih dahulu.");
        const msg = `Halo Admin NutriSmart, saya ingin mendaftar program ${selected.getAttribute('data-name')} seharga Rp ${parseInt(selected.value).toLocaleString('id-ID')}.`;
        window.open(`https://wa.me/6289605771798?text=${encodeURIComponent(msg)}`, '_blank');
    };
}

// ==============================================================================
// 3. DATABASE LENGKAP DBMP RSCM & FKUI (DAFTAR BAHAN MAKANAN PENUKAR)
// ==============================================================================

const DATABASE_DBMP_RSCM = [
    // --------------------------------------------------------------------------
    // GOLONGAN I: SUMBER KARBOHIDRAT
    // 1 Satuan Penukar = 175 Kalori, 4 g Protein, 40 g Karbohidrat (0 g Lemak)
    // --------------------------------------------------------------------------
    { name: "Bengkuang", portion: "320g (2 bj bsr)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Bihun", portion: "50g (½ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Biskuit", portion: "40g (4 bh bsr)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Bubur Beras", portion: "400g (2 gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Gadung", portion: "175g (1 ptg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Ganyong", portion: "185g (1 ptg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Gembili", portion: "185g (1 ptg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Havermout / Oatmeal", portion: "45g (5 ½ sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Jagung Segar", portion: "125g (3 bj sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Kentang", portion: "210g (2 bh sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Kentang Hitam", portion: "125g (12 bj)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Kraker", portion: "50g (5 bh bsr)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Maizena (Tepung Jagung)", portion: "50g (10 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Makaroni", portion: "50g (½ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Mi Basah", portion: "200g (2 gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Mi Kering", portion: "50g (1 gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Beras Giling (Nasi Putih)", portion: "100g (¾ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Beras ½ Giling", portion: "100g (¾ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Ketan Hitam", portion: "100g (¾ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Ketan Putih", portion: "100g (¾ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Tim", portion: "200g (1 gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Nasi Jagung", portion: "100g (¾ gls)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Roti Putih", portion: "70g (3 iris)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Roti Warna Coklat / Gandum", portion: "70g (3 iris)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Singkong", portion: "120g (1 ½ ptg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Sukun", portion: "150g (3 ptg sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Talas", portion: "125g (½ bj sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tape Beras Ketan", portion: "100g (5 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tape Singkong", portion: "100g (1 ptg sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Tapioka", portion: "50g (8 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Beras", portion: "50g (8 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Hunkwee", portion: "50g (10 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Sagu", portion: "50g (8 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Singkong", portion: "50g (5 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Tepung Terigu", portion: "50g (5 sdm)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Ubi Jalar Kuning", portion: "135g (1 bj sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },
    { name: "Krupuk Udang/Ikan", portion: "50g (5 bj sdg)", calories: 175, carbs: 40, protein: 4, lemak: 0, golongan: "Golongan I (Karbohidrat)" },

    // --------------------------------------------------------------------------
    // GOLONGAN II: SUMBER PROTEIN HEWANI
    // 1. Rendah Lemak (50 Kalori, 7 g Protein, 2 g Lemak, 0 g Karbo)
    // --------------------------------------------------------------------------
    { name: "Babat Sapi", portion: "40g (1 ptg kcl)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Cumi-cumi", portion: "45g (1 ekor kcl)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Daging Asap (Smoked Beef)", portion: "20g (1 lembar)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Daging Ayam Tanpa Kulit", portion: "40g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Daging Kerbau", portion: "35g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Dendeng Daging Sapi", portion: "15g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Dideh Sapi", portion: "35g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Gabus Kering (Ikan)", portion: "10g (1 ptg kcl)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Asin Kering", portion: "15g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Kakap", portion: "35g (1/3 ekor bsr)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Kembung", portion: "30g (1/3 ekor sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Lele", portion: "40g (½ ekor sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Mas", portion: "45g (1/3 ekor sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Mujair", portion: "30g (1/3 ekor kcl)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Peda", portion: "35g (1 ekor kcl)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Pindang", portion: "35g (½ ekor sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Ikan Segar", portion: "40g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Kepiting", portion: "50g (1/3 gls)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Kerang", portion: "90g (½ gls)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Lemuru (Ikan)", portion: "35g (1 ptg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Putih Telur Ayam", portion: "65g (2 ½ btr)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Rebon Kering", portion: "10g (2 sdm)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Rebon Segar", portion: "45g (2 sdm)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Selar Kering (Ikan)", portion: "20g (1 ekor)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Sepat Kering (Ikan)", portion: "20g (1 ptg sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Teri Kering", portion: "15g (1 sdm)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Teri Nasi", portion: "20g (1/3 gls)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },
    { name: "Udang Segar", portion: "35g (5 ekor sdg)", calories: 50, protein: 7, lemak: 2, carbs: 0, golongan: "Golongan II (Protein Hewani Rendah Lemak)" },

    // 2. Lemak Sedang (75 Kalori, 7 g Protein, 5 g Lemak, 0 g Karbo)
    { name: "Bakso Sapi", portion: "170g (10 bj sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Daging Anak Sapi", portion: "35g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Daging Domba", portion: "40g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Daging Kambing", portion: "40g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Daging Sapi", portion: "35g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Ginjal Sapi", portion: "45g (1 ptg bsr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Hati Ayam", portion: "30g (1 bh sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Hati Babi", portion: "35g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Hati Sapi", portion: "35g (1 ptg sdg)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Otak Sapi", portion: "60g (1 ptg bsr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Telur Ayam", portion: "55g (1 btr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Telur Bebek Asin", portion: "50g (1 btr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Telur Penyu", portion: "60g (2 btr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Telur Puyuh", portion: "55g (5 btr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },
    { name: "Usus Sapi", portion: "50g (1 ptg bsr)", calories: 75, protein: 7, lemak: 5, carbs: 0, golongan: "Golongan II (Protein Hewani Lemak Sedang)" },

    // 3. Tinggi Lemak (150 Kalori, 7 g Protein, 13 g Lemak, 0 g Karbo)
    { name: "Daging Bebek", portion: "45g (1 ptg sdg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Belut", portion: "50g (3 ekor kcl)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Corned Beef (Kornet)", portion: "45g (3 sdm)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Daging Ayam Dengan Kulit", portion: "40g (1 ptg sdg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Daging Babi", portion: "50g (1 ptg sdg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Ham", portion: "40g (1 ½ ptg kcl)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Sardencis (Sarden)", portion: "35g (½ ptg sdg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Sosis", portion: "50g (½ ptg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Kuning Telur Ayam", portion: "45g (4 btr)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Telur Bebek", portion: "55g (1 btr)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },
    { name: "Telur Ikan", portion: "40g (1 ptg sdg)", calories: 150, protein: 7, lemak: 13, carbs: 0, golongan: "Golongan II (Protein Hewani Tinggi Lemak)" },

    // --------------------------------------------------------------------------
    // GOLONGAN III: SUMBER PROTEIN NABATI
    // 1 Satuan Penukar = 75 Kalori, 5 g Protein, 3 g Lemak, 7 g Karbohidrat
    // --------------------------------------------------------------------------
    { name: "Kacang Hijau", portion: "20g (2 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Kedele", portion: "25g (2 ½ sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Merah", portion: "20g (2 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Mente (Mede)", portion: "15g (1 ½ sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Tanah", portion: "15g (2 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Tanah Kupas", portion: "15g (2 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kacang Tolo", portion: "20g (2 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Keju Kacang Tanah (Selai Kacang)", portion: "15g (1 sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Kembang Tahu", portion: "20g (1 lembar)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Oncom", portion: "40g (2 ptg kcl)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Pete Segar", portion: "55g (½ gls)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Tahu", portion: "110g (1 bj bsr)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Tempe", portion: "50g (1 ptg sdg)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },
    { name: "Sari Dele Bubuk", portion: "25g (2 ½ sdm)", calories: 75, protein: 5, lemak: 3, carbs: 7, golongan: "Golongan III (Protein Nabati)" },

    // --------------------------------------------------------------------------
    // GOLONGAN IV: SAYURAN
    // Sayuran B (100g = 25 Kalori, 1 g Protein, 5 g Karbohidrat)
    // --------------------------------------------------------------------------
    { name: "Bayam", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Kangkung", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Brokoli", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Buncis", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Wortel", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Kembang Kol", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Sawi", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Terong", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Taoge Kacang Hijau", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Labu Siam", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Pare", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Kacang Panjang", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Kol", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    { name: "Rebung", portion: "100g (1 gls)", calories: 25, carbs: 5, protein: 1, lemak: 0.2, golongan: "Golongan IV (Sayuran B)" },
    // Sayuran C (100g = 50 Kalori, 3 g Protein, 10 g Karbohidrat)
    { name: "Daun Singkong", portion: "100g (1 gls)", calories: 50, carbs: 10, protein: 3, lemak: 0.3, golongan: "Golongan IV (Sayuran C)" },
    { name: "Daun Katuk", portion: "100g (1 gls)", calories: 50, carbs: 10, protein: 3, lemak: 0.3, golongan: "Golongan IV (Sayuran C)" },
    { name: "Daun Pepaya", portion: "100g (1 gls)", calories: 50, carbs: 10, protein: 3, lemak: 0.3, golongan: "Golongan IV (Sayuran C)" },
    { name: "Nangka Muda", portion: "100g (1 gls)", calories: 50, carbs: 10, protein: 3, lemak: 0.3, golongan: "Golongan IV (Sayuran C)" },
    { name: "Melinjo (Biji/Kulit)", portion: "100g (1 gls)", calories: 50, carbs: 10, protein: 3, lemak: 0.3, golongan: "Golongan IV (Sayuran C)" },
    // Sayuran A (Sangat Rendah Kalori: ~5 Kalori)
    { name: "Ketimun (Timun)", portion: "100g", calories: 5, carbs: 1, protein: 0.5, lemak: 0, golongan: "Golongan IV (Sayuran A)" },
    { name: "Tomat Segar", portion: "100g", calories: 15, carbs: 3, protein: 0.8, lemak: 0.2, golongan: "Golongan IV (Sayuran A)" },
    { name: "Slada (Selada)", portion: "100g", calories: 10, carbs: 2, protein: 0.8, lemak: 0.1, golongan: "Golongan IV (Sayuran A)" },
    { name: "Gambas (Oyong)", portion: "100g", calories: 10, carbs: 2, protein: 0.6, lemak: 0, golongan: "Golongan IV (Sayuran A)" },

    // --------------------------------------------------------------------------
    // GOLONGAN V: BUAH-BUAHAN DAN GULA
    // 1 Satuan Penukar = 50 Kalori, 12 g Karbohidrat (0 g Protein, 0 g Lemak)
    // --------------------------------------------------------------------------
    { name: "Anggur", portion: "165g (20 bh sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Apel Merah", portion: "85g (1 bh kcl)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Apel Malang", portion: "75g (1 bh sdg)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Arbei / Strawberry Liar", portion: "135g (6 bh sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Belimbing", portion: "140g (1 bh bsr)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Blewah", portion: "70g (1 ptg sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Cempedak", portion: "45g (7 bj sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Duku", portion: "80g (9 bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Durian", portion: "35g (2 bj bsr)", calories: 50, carbs: 12, protein: 0.8, lemak: 1, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jambu Air", portion: "110g (2 bh bsr)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jambu Biji", portion: "100g (1 bh bsr)", calories: 50, carbs: 12, protein: 0.8, lemak: 0.2, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jambu Bol", portion: "90g (1 bh kcl)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jambu Monyet", portion: "80g (1 bh bsr)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jeruk Bali", portion: "105g (1 ptg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jeruk Garut", portion: "115g (1 bh sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jeruk Manis", portion: "110g (2 bh sdg)", calories: 50, carbs: 12, protein: 0.6, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Jeruk Nipis", portion: "135g (1 ¼ gls)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kolang-kaling", portion: "25g (5 bj sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kedondong", portion: "120g (2 bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kemang", portion: "105g (1 bh bsr)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kesemek", portion: "65g (½ bh)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kurma", portion: "15g (3 bh)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Kiwi", portion: "110g (1 ½ bh)", calories: 50, carbs: 12, protein: 0.6, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Lontar (Siwalan)", portion: "185g (16 bh)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Lychee (Leci)", portion: "75g (10 bh)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Mangga", portion: "90g (¾ bh bsr)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Manggis", portion: "80g (2 bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Markisa", portion: "35g (¾ bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Melon", portion: "190g (1 ptg bsr)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Menteng", portion: "75g (4 bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Nangka Masak", portion: "45g (3 bj sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Nanas", portion: "95g (¼ bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pala (Daging)", portion: "120g (4 bh sdg)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Peach (Persik)", portion: "115g (1 bh kcl)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pear", portion: "85g (½ bh sdg)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pepaya", portion: "110g (1 ptg bsr)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pisang Ambon", portion: "50g (1 bh kcl)", calories: 50, carbs: 12, protein: 0.6, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pisang Kepok", portion: "45g (1 bh)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pisang Mas", portion: "40g (2 bh)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Pisang Raja Sereh", portion: "40g (2 bh kcl)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Rambutan", portion: "75g (8 bh)", calories: 50, carbs: 12, protein: 0.4, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Sawo", portion: "55g (1 bh sdg)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Salak", portion: "65g (2 bh sdg)", calories: 50, carbs: 12, protein: 0.3, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Semangka", portion: "180g (2 ptg sdg)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Sirsak", portion: "60g (½ gls)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Srikaya", portion: "50g (2 bh bsr)", calories: 50, carbs: 12, protein: 0.5, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Strawberry", portion: "215g (4 bh bsr)", calories: 50, carbs: 12, protein: 0.6, lemak: 0, golongan: "Golongan V (Buah-buahan)" },
    { name: "Gula Pasir", portion: "13g (1 sdm)", calories: 50, carbs: 12, protein: 0, lemak: 0, golongan: "Golongan V (Gula)" },
    { name: "Madu", portion: "15g (1 sdm)", calories: 50, carbs: 12, protein: 0.1, lemak: 0, golongan: "Golongan V (Gula)" },

    // --------------------------------------------------------------------------
    // GOLONGAN VI: SUSU
    // --------------------------------------------------------------------------
    // 1. Susu Tanpa Lemak (75 Kalori, 7 g Protein, 10 g Karbohidrat, 0 g Lemak)
    { name: "Susu Skim Cair", portion: "200g (1 gls)", calories: 75, protein: 7, carbs: 10, lemak: 0, golongan: "Golongan VI (Susu Tanpa Lemak)" },
    { name: "Tepung Susu Skim", portion: "20g (4 sdm)", calories: 75, protein: 7, carbs: 10, lemak: 0, golongan: "Golongan VI (Susu Tanpa Lemak)" },
    { name: "Yoghurt Non Fat", portion: "120g (2/3 gls)", calories: 75, protein: 7, carbs: 10, lemak: 0, golongan: "Golongan VI (Susu Tanpa Lemak)" },
    // 2. Susu Rendah Lemak (125 Kalori, 7 g Protein, 10 g Karbohidrat, 6 g Lemak)
    { name: "Keju", portion: "35g (1 ptg kcl)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    { name: "Susu Kambing", portion: "165g (¾ gls)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    { name: "Susu Kental Tidak Manis", portion: "100g (½ gls)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    { name: "Susu Sapi", portion: "200g (1 gls)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    { name: "Tepung Susu Asam", portion: "35g (7 sdm)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    { name: "Yogurt Susu Penuh", portion: "200g (1 gls)", calories: 125, protein: 7, carbs: 10, lemak: 6, golongan: "Golongan VI (Susu Rendah Lemak)" },
    // 3. Susu Tinggi Lemak (150 Kalori, 7 g Protein, 10 g Karbohidrat, 10 g Lemak)
    { name: "Susu Kerbau", portion: "100g (½ gls)", calories: 150, protein: 7, carbs: 10, lemak: 10, golongan: "Golongan VI (Susu Tinggi Lemak)" },
    { name: "Tepung Susu Penuh", portion: "30g (6 sdm)", calories: 150, protein: 7, carbs: 10, lemak: 10, golongan: "Golongan VI (Susu Tinggi Lemak)" },

    // --------------------------------------------------------------------------
    // GOLONGAN VII: MINYAK / LEMAK
    // 1 Satuan Penukar = 50 Kalori, 5 g Lemak (0 g Protein, 0 g Karbo)
    // --------------------------------------------------------------------------
    // 1. Lemak Tidak Jenuh
    { name: "Alpukat", portion: "60g (½ bh bsr)", calories: 50, lemak: 5, protein: 0.6, carbs: 2.5, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Biji Labu Merah", portion: "10g (2 bj)", calories: 50, lemak: 5, protein: 1.5, carbs: 0.5, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Kacang Almond", portion: "10g (7 bj)", calories: 50, lemak: 5, protein: 1.5, carbs: 0.8, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Margarin Jagung", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Mayonnaise", portion: "20g (2 sdm)", calories: 50, lemak: 5, protein: 0.2, carbs: 0.5, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Biji Kapas", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Bunga Matahari", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Jagung", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Kacang Kedele", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Kacang Tanah", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Safflower", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    { name: "Minyak Zaitun (Olive Oil)", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Tidak Jenuh)" },
    // 2. Lemak Jenuh
    { name: "Lemak Babi", portion: "5g (1 ptg kcl)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Mentega (Butter)", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0.1, carbs: 0, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Santan (Peras dengan Air)", portion: "40g (1/3 gls)", calories: 50, lemak: 5, protein: 0.5, carbs: 1, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Kelapa Parut", portion: "15g (1 ptg kcl)", calories: 50, lemak: 5, protein: 0.5, carbs: 1, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Keju Krim (Cream Cheese)", portion: "15g (1 ptg kcl)", calories: 50, lemak: 5, protein: 1, carbs: 0.5, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Minyak Kelapa", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Jenuh)" },
    { name: "Minyak Kelapa Sawit", portion: "5g (1 sdt)", calories: 50, lemak: 5, protein: 0, carbs: 0, golongan: "Golongan VII (Lemak Jenuh)" },

    // --------------------------------------------------------------------------
    // GOLONGAN VIII: MAKANAN RENDAH / TANPA KALORI (<20 Kalori, <5g Karbo)
    // --------------------------------------------------------------------------
    { name: "Agar-agar Plain", portion: "1 porsi", calories: 5, carbs: 1, protein: 0.2, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Air Kaldu Bening", portion: "1 mangkok", calories: 15, carbs: 0.5, protein: 1.5, lemak: 0.5, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Air Mineral / Air Putih", portion: "1 gelas (250ml)", calories: 0, carbs: 0, protein: 0, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Cuka Makan", portion: "1 sdm", calories: 2, carbs: 0.1, protein: 0, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Gelatin", portion: "1 sdm", calories: 15, carbs: 0, protein: 3.5, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Gula Alternatif (Stevia / Aspartam)", portion: "1 sachet", calories: 0, carbs: 0, protein: 0, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Kecap Manis", portion: "1 sdm", calories: 20, carbs: 4.5, protein: 0.5, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Kopi Hitam Tanpa Gula", portion: "1 cangkir", calories: 2, carbs: 0.2, protein: 0.1, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Teh Tawar Hijau/Hitam", portion: "1 cangkir", calories: 1, carbs: 0.2, protein: 0, lemak: 0, golongan: "Golongan VIII (Tanpa Kalori)" },
    { name: "Biji Wijen", portion: "2 sdm", calories: 20, carbs: 1, protein: 0.8, lemak: 1.5, golongan: "Golongan VIII (Tanpa Kalori)" },

    // --------------------------------------------------------------------------
    // MAKANAN & MINUMAN OLAHAN POPULER INDONESIA
    // --------------------------------------------------------------------------
    { name: "Nasi Goreng Spesial Telur", portion: "1 piring (200g)", calories: 380, carbs: 46.0, lemak: 17.5, protein: 11.2, golongan: "Olahan Populer" },
    { name: "Nasi Uduk Komplit", portion: "1 porsi (200g)", calories: 420, carbs: 52.0, lemak: 19.0, protein: 10.5, golongan: "Olahan Populer" },
    { name: "Nasi Padang Rendang Komplit", portion: "1 porsi lengkap", calories: 680, carbs: 68.0, lemak: 34.0, protein: 28.0, golongan: "Olahan Populer" },
    { name: "Rendang Daging Sapi", portion: "1 potong (100g)", calories: 285, carbs: 6.5, lemak: 21.8, protein: 24.2, golongan: "Olahan Populer" },
    { name: "Ayam Goreng Crispy Dada", portion: "1 potong (120g)", calories: 330, carbs: 14.0, lemak: 19.5, protein: 26.0, golongan: "Olahan Populer" },
    { name: "Ayam Bakar Madu / Kecap", portion: "1 potong (100g)", calories: 215, carbs: 5.0, lemak: 9.5, protein: 27.5, golongan: "Olahan Populer" },
    { name: "Mie Goreng Instan", portion: "1 bungkus (85g)", calories: 390, carbs: 54.0, lemak: 16.5, protein: 8.0, golongan: "Olahan Populer" },
    { name: "Mie Ayam Bakso", portion: "1 mangkok (250g)", calories: 420, carbs: 56.0, lemak: 15.0, protein: 18.0, golongan: "Olahan Populer" },
    { name: "Seblak Komplit Sosis Telur", portion: "1 mangkok (200g)", calories: 460, carbs: 58.0, lemak: 22.0, protein: 12.0, golongan: "Olahan Populer" },
    { name: "Soto Ayam Bening", portion: "1 mangkok (250g)", calories: 260, carbs: 18.0, lemak: 11.0, protein: 19.0, golongan: "Olahan Populer" },
    { name: "Sate Ayam Bumbu Kacang", portion: "5 tusuk (100g)", calories: 250, carbs: 10.0, lemak: 14.0, protein: 22.0, golongan: "Olahan Populer" },
    { name: "Telur Dadar Goreng Minyak", portion: "1 butir (60g)", calories: 135, carbs: 1.2, lemak: 11.2, protein: 8.0, golongan: "Olahan Populer" },
    { name: "Tempe Goreng Tepung", portion: "1 potong (50g)", calories: 120, carbs: 8.5, lemak: 7.2, protein: 6.8, golongan: "Olahan Populer" },
    { name: "Tahu Goreng Crispy", portion: "1 buah (50g)", calories: 85, carbs: 3.0, lemak: 6.0, protein: 7.0, golongan: "Olahan Populer" },
    { name: "Martabak Telur Daging", portion: "2 potong (120g)", calories: 380, carbs: 22.0, lemak: 26.0, protein: 15.0, golongan: "Olahan Populer" },
    { name: "Martabak Manis Coklat Keju", portion: "1 potong (100g)", calories: 360, carbs: 48.0, lemak: 17.0, protein: 7.0, golongan: "Olahan Populer" },
    { name: "Es Teh Manis", portion: "1 gelas (250ml)", calories: 95, carbs: 24.0, lemak: 0.0, protein: 0.0, golongan: "Minuman" },
    { name: "Kopi Susu Gula Aren", portion: "1 cup (300ml)", calories: 230, carbs: 34.0, lemak: 9.5, protein: 4.2, golongan: "Minuman" },
    { name: "Boba Milk Tea Brown Sugar", portion: "1 cup (400ml)", calories: 390, carbs: 68.0, lemak: 12.0, protein: 3.5, golongan: "Minuman" },
    { name: "Jus Alpukat Susu Kental Manis", portion: "1 gelas (300ml)", calories: 290, carbs: 38.0, lemak: 14.5, protein: 3.8, golongan: "Minuman" }
];

// Mengambil seluruh database makanan gabungan (DBMP RSCM + User Custom Foods dari LocalStorage)
function getFullFoodDatabase() {
    const customFoods = JSON.parse(localStorage.getItem('nutrismart_custom_foods') || '[]');
    return [...customFoods, ...DATABASE_DBMP_RSCM];
}

// Menyimpan makanan/minuman baru ke database (LocalStorage + Backend MySQL)
async function simpanMakananKeDatabase(newFood) {
    // 1. Simpan ke LocalStorage
    const customFoods = JSON.parse(localStorage.getItem('nutrismart_custom_foods') || '[]');
    // Cek duplikasi nama
    const idx = customFoods.findIndex(f => f.name.toLowerCase() === newFood.name.toLowerCase());
    if (idx >= 0) {
        customFoods[idx] = newFood;
    } else {
        customFoods.unshift(newFood);
    }
    localStorage.setItem('nutrismart_custom_foods', JSON.stringify(customFoods));

    // 2. Kirim ke API PHP MySQL (jika server aktif)
    try {
        await fetch('api.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(newFood)
        });
    } catch (e) {
        console.log("Menyimpan secara lokal (MySQL API offline).");
    }
}

// ==============================================================================
// 4. DAILY NUTRITION TRACKER & EARLY WARNING SYSTEM (EWS KEMENKES RI)
// ==============================================================================
// 4. DAILY NUTRITION TRACKER, TARGET CUSTOM (HARRIS-BENEDICT), & EARLY WARNING SYSTEM
// ==============================================================================

const STANDAR_KEMENKES_DEFAULT = {
    kalori: 2150,    // Standar rata-rata AKG Dewasa Kemenkes (kkal)
    lemak: 67,       // Batas Maksimal Anjuran Kemenkes GGL (gram)
    karbo: 300,      // Batas rata-rata karbohidrat harian (gram)
    protein: 65      // Target kecukupan protein harian (gram)
};

// State penyimpanan hasil hitung Harris-Benedict sementara
let currentHbCalculation = null;

// Mengambil target gizi aktif (kustom personal atau standar default Kemenkes)
function getActiveNutritionTargets() {
    const saved = localStorage.getItem('nutrismart_custom_targets');
    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.kalori > 0) {
                return {
                    kalori: parseFloat(parsed.kalori) || STANDAR_KEMENKES_DEFAULT.kalori,
                    lemak: parseFloat(parsed.lemak) || STANDAR_KEMENKES_DEFAULT.lemak,
                    karbo: parseFloat(parsed.karbo) || STANDAR_KEMENKES_DEFAULT.karbo,
                    protein: parseFloat(parsed.protein) || STANDAR_KEMENKES_DEFAULT.protein,
                    isCustom: true,
                    userProfile: parsed.userProfile || null
                };
            }
        } catch (e) {
            console.error("Gagal membaca target nutrisi kustom:", e);
        }
    }
    return {
        ...STANDAR_KEMENKES_DEFAULT,
        isCustom: false,
        userProfile: null
    };
}

// Menampilkan / Menyembunyikan Panel Konfigurasi Target
window.toggleTargetConfigCard = function(forceState = null) {
    const card = document.getElementById('target-config-card');
    const label = document.getElementById('btn-target-toggle-label');
    if (!card) return;

    const willShow = (forceState !== null) ? forceState : (card.style.display === 'none' || card.style.display === '');
    card.style.display = willShow ? 'block' : 'none';
    
    if (label) {
        label.textContent = willShow ? 'Tutup Panel Target' : 'Atur Target Kebutuhan (Harris-Benedict)';
    }

    if (willShow) {
        card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
};

// Form Submit Handler
window.handleFormHarrisBenedict = function(e) {
    e.preventDefault();
    hitungKebutuhanHarrisBenedict();
};

// Menghitung kebutuhan harian menggunakan rumus Harris-Benedict (Langkah 1)
window.hitungKebutuhanHarrisBenedict = function(silent = false) {
    const genderEl = document.getElementById('hb-gender');
    const bbEl = document.getElementById('hb-bb');
    const tbEl = document.getElementById('hb-tb');
    const usiaEl = document.getElementById('hb-usia');
    const actEl = document.getElementById('hb-aktivitas');

    if (!genderEl || !bbEl || !tbEl || !usiaEl || !actEl) return false;

    const gender = genderEl.value;
    const bb = parseFloat(bbEl.value);
    const tb = parseFloat(tbEl.value);
    const usia = parseInt(usiaEl.value);
    const act = parseFloat(actEl.value) || 1.2;

    if (isNaN(bb) || isNaN(tb) || isNaN(usia) || bb <= 0 || tb <= 0 || usia <= 0) {
        if (!silent) {
            alert("Harap lengkapi data Berat Badan (BB), Tinggi Badan (TB), dan Usia dengan angka yang valid!");
        }
        return false;
    }

    // 1. Rumus Revised Harris-Benedict
    // Pria: BMR = 88.362 + (13.397 × BB) + (4.799 × TB) - (5.677 × Usia)
    // Wanita: BMR = 447.593 + (9.247 × BB) + (3.098 × TB) - (4.330 × Usia)
    let bmr = 0;
    if (gender === 'male') {
        bmr = 88.362 + (13.397 * bb) + (4.799 * tb) - (5.677 * usia);
    } else {
        bmr = 447.593 + (9.247 * bb) + (3.098 * tb) - (4.330 * usia);
    }

    // 2. TDEE (Kebutuhan Energi Maksimal Harian Sesuai Aktivitas)
    const tdee = Math.round(bmr * act);

    // 3. Rekomendasi Pembagian Makronutrisi Standar Medis & Gizi Klinis:
    // Kalori = TDEE
    // Lemak = 25% dari Kalori / 9 kkal per gram
    // Karbohidrat = 60% dari Kalori / 4 kkal per gram
    // Protein = 15% dari Kalori / 4 kkal per gram (1.0 - 1.2g/kg BB)
    const recCal = tdee;
    const recFat = Math.round(((tdee * 0.25) / 9) * 10) / 10;
    const recCarb = Math.round(((tdee * 0.60) / 4) * 10) / 10;
    const recProt = Math.round(((tdee * 0.15) / 4) * 10) / 10;

    // Simpan ke state
    currentHbCalculation = {
        gender: gender,
        bb: bb,
        tb: tb,
        usia: usia,
        aktivitas: act,
        bmr: Math.round(bmr),
        tdee: tdee,
        kalori: recCal,
        lemak: recFat,
        karbo: recCarb,
        protein: recProt
    };

    // Update Tampilan Hasil Hitung BMR & TDEE
    const resBmr = document.getElementById('hb-res-bmr');
    const resTdee = document.getElementById('hb-res-tdee');
    const summaryBox = document.getElementById('hb-calc-summary');
    const formulaText = document.getElementById('hb-formula-text');

    if (resBmr) resBmr.textContent = Math.round(bmr).toLocaleString('id-ID');
    if (resTdee) resTdee.textContent = tdee.toLocaleString('id-ID');
    if (formulaText) {
        const genderLabel = gender === 'male' ? 'Pria' : 'Wanita';
        const formulaStr = gender === 'male' 
            ? `88.362 + (13.397 × ${bb}) + (4.799 × ${tb}) - (5.677 × ${usia}) = ${Math.round(bmr)} kkal`
            : `447.593 + (9.247 × ${bb}) + (3.098 × ${tb}) - (4.330 × ${usia}) = ${Math.round(bmr)} kkal`;
        formulaText.innerHTML = `<strong>${genderLabel}:</strong> ${formulaStr}.<br><strong>Total Kebutuhan Maksimal (TDEE):</strong> ${Math.round(bmr)} × faktor aktivitas (${act}) = <strong>${tdee.toLocaleString('id-ID')} kkal/hari</strong>.`;
    }
    if (summaryBox) summaryBox.style.display = 'block';

    // Update Kolom Rekomendasi di Tabel
    const recCalEl = document.getElementById('hb-rec-cal');
    const recFatEl = document.getElementById('hb-rec-fat');
    const recCarbEl = document.getElementById('hb-rec-carb');
    const recProtEl = document.getElementById('hb-rec-prot');

    if (recCalEl) recCalEl.textContent = `${tdee.toLocaleString('id-ID')} kkal`;
    if (recFatEl) recFatEl.textContent = `${recFat} g`;
    if (recCarbEl) recCarbEl.textContent = `${recCarb} g`;
    if (recProtEl) recProtEl.textContent = `${recProt} g`;

    // Masukkan ke Input Tabel (Langkah 2) dan Buka Kunci (Unlock)
    const inCal = document.getElementById('input-target-cal');
    const inFat = document.getElementById('input-target-fat');
    const inCarb = document.getElementById('input-target-carb');
    const inProt = document.getElementById('input-target-prot');
    const btnSave = document.getElementById('btn-tetapkan-target');

    if (inCal) { inCal.disabled = false; inCal.value = recCal; }
    if (inFat) { inFat.disabled = false; inFat.value = recFat; }
    if (inCarb) { inCarb.disabled = false; inCarb.value = recCarb; }
    if (inProt) { inProt.disabled = false; inProt.value = recProt; }
    if (btnSave) btnSave.disabled = false;

    // Update Banner Status Tabel
    const tableBanner = document.getElementById('hb-table-banner');
    const bannerIcon = document.getElementById('hb-banner-icon');
    const bannerText = document.getElementById('hb-banner-text');

    if (tableBanner && bannerIcon && bannerText) {
        tableBanner.className = 'hb-table-banner unlocked';
        bannerIcon.className = 'fa-solid fa-circle-check';
        bannerText.innerHTML = `<strong>Tabel Terbuka:</strong> Hasil perhitungan Harris-Benedict (Maks: <strong>${tdee.toLocaleString('id-ID')} kkal</strong>) telah dimasukkan ke dalam tabel di bawah. Anda dapat menyesuaikan angka jika diinginkan, lalu klik <strong>"Tetapkan Target Kebutuhan Harian"</strong>.`;
    }

    if (!silent) {
        showToast(`✅ Perhitungan Harris-Benedict selesai: Kebutuhan maksimal harian Anda adalah ${tdee.toLocaleString('id-ID')} kkal.`);
    }

    return true;
};

// Menetapkan / Menyimpan Target Kalori, Lemak, Karbo, dan Protein ke Tracker
window.tetapkanTargetKebutuhan = function() {
    // Validasi prasyarat: harus memasukkan data BB, TB, Usia dan menghitung dengan Harris-Benedict
    if (!currentHbCalculation) {
        alert("⚠️ Sebelum menetapkan kalori, lemak total, karbohidrat dan protein, Anda harus memasukkan data BB, TB, dan Usia terlebih dahulu dan menekan tombol 'Hitung Kebutuhan Maksimal (Harris-Benedict)'!");
        const formEl = document.getElementById('form-harris-benedict');
        if (formEl) formEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
    }

    const inCal = document.getElementById('input-target-cal');
    const inFat = document.getElementById('input-target-fat');
    const inCarb = document.getElementById('input-target-carb');
    const inProt = document.getElementById('input-target-prot');

    const cal = parseFloat(inCal?.value);
    const fat = parseFloat(inFat?.value);
    const carb = parseFloat(inCarb?.value);
    const prot = parseFloat(inProt?.value);

    if (isNaN(cal) || isNaN(fat) || isNaN(carb) || isNaN(prot) || cal <= 0 || fat <= 0 || carb <= 0 || prot <= 0) {
        alert("Harap masukkan nilai target kalori, lemak, karbohidrat, dan protein yang valid (angka positif di atas 0).");
        return;
    }

    const customTargetData = {
        kalori: Math.round(cal),
        lemak: Math.round(fat * 10) / 10,
        karbo: Math.round(carb * 10) / 10,
        protein: Math.round(prot * 10) / 10,
        isCustom: true,
        userProfile: {
            gender: currentHbCalculation.gender,
            bb: currentHbCalculation.bb,
            tb: currentHbCalculation.tb,
            usia: currentHbCalculation.usia,
            aktivitas: currentHbCalculation.aktivitas,
            bmr: currentHbCalculation.bmr,
            tdee: currentHbCalculation.tdee
        },
        savedAt: new Date().toISOString()
    };

    localStorage.setItem('nutrismart_custom_targets', JSON.stringify(customTargetData));

    // Update Badge & Dashboard Metrics
    updateActiveTargetBadge();
    renderDailyLogAndMetrics(false);

    showToast(`🎯 Target gizi harian (${Math.round(cal).toLocaleString('id-ID')} kkal) berhasil ditetapkan dan diterapkan ke tracker!`);

    // Gulir halus ke kartu tracker harian
    const trackerEl = document.querySelector('.tracker-wrapper');
    if (trackerEl) {
        trackerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

// Mengembalikan Target ke Standar Default Kemenkes RI
window.resetTargetKeStandar = function() {
    if (confirm("Apakah Anda ingin mereset target gizi dan kembali menggunakan Standar Rata-Rata AKG Kemenkes RI (2.150 kkal)?")) {
        localStorage.removeItem('nutrismart_custom_targets');
        currentHbCalculation = null;

        // Reset input tabel & kunci kembali
        const inCal = document.getElementById('input-target-cal');
        const inFat = document.getElementById('input-target-fat');
        const inCarb = document.getElementById('input-target-carb');
        const inProt = document.getElementById('input-target-prot');
        const btnSave = document.getElementById('btn-tetapkan-target');

        if (inCal) { inCal.disabled = true; inCal.value = ''; }
        if (inFat) { inFat.disabled = true; inFat.value = ''; }
        if (inCarb) { inCarb.disabled = true; inCarb.value = ''; }
        if (inProt) { inProt.disabled = true; inProt.value = ''; }
        if (btnSave) btnSave.disabled = true;

        // Reset rekomendasi
        const recCalEl = document.getElementById('hb-rec-cal');
        const recFatEl = document.getElementById('hb-rec-fat');
        const recCarbEl = document.getElementById('hb-rec-carb');
        const recProtEl = document.getElementById('hb-rec-prot');
        if (recCalEl) recCalEl.textContent = '-';
        if (recFatEl) recFatEl.textContent = '-';
        if (recCarbEl) recCarbEl.textContent = '-';
        if (recProtEl) recProtEl.textContent = '-';

        // Reset summary BMR
        const summaryBox = document.getElementById('hb-calc-summary');
        if (summaryBox) summaryBox.style.display = 'none';

        // Reset banner tabel
        const tableBanner = document.getElementById('hb-table-banner');
        const bannerIcon = document.getElementById('hb-banner-icon');
        const bannerText = document.getElementById('hb-banner-text');
        if (tableBanner && bannerIcon && bannerText) {
            tableBanner.className = 'hb-table-banner locked';
            bannerIcon.className = 'fa-solid fa-lock';
            bannerText.innerHTML = `Tabel terkunci. Silakan masukkan data <strong>BB, TB, dan Usia</strong> pada Langkah 1 di atas lalu klik <strong>"Hitung Kebutuhan Maksimal"</strong> untuk menetapkan target gizi Anda.`;
        }

        updateActiveTargetBadge();
        renderDailyLogAndMetrics(false);

        showToast("ℹ️ Target gizi telah dikembalikan ke Standar Rata-Rata AKG Kemenkes RI (2.150 kkal).");
    }
};

// Menampilkan Status Badge Target pada Header Tracker
function updateActiveTargetBadge() {
    const container = document.getElementById('active-target-badge-container');
    if (!container) return;

    const targets = getActiveNutritionTargets();
    if (targets.isCustom && targets.userProfile) {
        const p = targets.userProfile;
        const gText = p.gender === 'male' ? 'Pria' : 'Wanita';
        container.innerHTML = `
            <span class="profile-pill-active">
                <i class="fa-solid fa-user-check"></i> Target Personal: 
                <strong>${gText}</strong> &bull; BB <strong>${p.bb}kg</strong> &bull; TB <strong>${p.tb}cm</strong> &bull; Usia <strong>${p.usia}th</strong> 
                &bull; Maks: <strong>${Math.round(targets.kalori).toLocaleString('id-ID')} kkal</strong>
                <button type="button" class="btn-pill-reset" onclick="resetTargetKeStandar()" title="Kembali ke Standar Default Kemenkes">
                    <i class="fa-solid fa-rotate-left"></i> Reset Standar
                </button>
            </span>
        `;
    } else {
        container.innerHTML = `
            <span class="profile-pill-default">
                <i class="fa-solid fa-circle-info"></i> Standar Umum AKG Kemenkes (2.150 kkal)
                <button type="button" class="btn-pill-action" onclick="toggleTargetConfigCard(true)">
                    <i class="fa-solid fa-sliders"></i> Personalisasi Sesuai BB/TB
                </button>
            </span>
        `;
    }
}

function setupPencarianDanTracker() {
    const dateEl = document.getElementById('today-date-display');
    if (dateEl) {
        const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
        dateEl.innerHTML = `<i class="fa-regular fa-calendar-check"></i> ${new Date().toLocaleDateString('id-ID', options)}`;
    }

    // Inisialisasi Badge Target Aktif
    updateActiveTargetBadge();

    // Cek jika ada data profil yang tersimpan atau kalkulasi BMR sebelumnya
    const saved = localStorage.getItem('nutrismart_custom_targets');
    const lastBmr = localStorage.getItem('nutrismart_last_bmr_calc');
    let profileToLoad = null;

    if (saved) {
        try {
            const parsed = JSON.parse(saved);
            if (parsed && parsed.userProfile) profileToLoad = parsed.userProfile;
        } catch (e) {}
    } else if (lastBmr) {
        try {
            profileToLoad = JSON.parse(lastBmr);
        } catch (e) {}
    }

    if (profileToLoad) {
        const gEl = document.getElementById('hb-gender');
        const bEl = document.getElementById('hb-bb');
        const tEl = document.getElementById('hb-tb');
        const uEl = document.getElementById('hb-usia');
        const aEl = document.getElementById('hb-aktivitas');

        if (gEl && profileToLoad.gender) gEl.value = profileToLoad.gender;
        if (bEl && profileToLoad.bb) bEl.value = profileToLoad.bb;
        else if (bEl && profileToLoad.weight) bEl.value = profileToLoad.weight;
        if (tEl && profileToLoad.tb) tEl.value = profileToLoad.tb;
        else if (tEl && profileToLoad.height) tEl.value = profileToLoad.height;
        if (uEl && profileToLoad.usia) uEl.value = profileToLoad.usia;
        else if (uEl && profileToLoad.age) uEl.value = profileToLoad.age;
        if (aEl && profileToLoad.aktivitas) aEl.value = profileToLoad.aktivitas;

        // Hitung secara senyap agar tabel terbuka dengan angka tersimpan
        hitungKebutuhanHarrisBenedict(true);

        // Jika tersimpan target spesifik, pulihkan nilai input tabel
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                const inCal = document.getElementById('input-target-cal');
                const inFat = document.getElementById('input-target-fat');
                const inCarb = document.getElementById('input-target-carb');
                const inProt = document.getElementById('input-target-prot');
                if (inCal && parsed.kalori) inCal.value = parsed.kalori;
                if (inFat && parsed.lemak) inFat.value = parsed.lemak;
                if (inCarb && parsed.karbo) inCarb.value = parsed.karbo;
                if (inProt && parsed.protein) inProt.value = parsed.protein;
            } catch (e) {}
        }
    }

    // Buka panel target otomatis jika parameter query URL adalah action=set_target
    try {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('action') === 'set_target') {
            toggleTargetConfigCard(true);
        }
    } catch (e) {}

    renderDailyLogAndMetrics(false);
}

function getDailyFoodLog() {
    return JSON.parse(localStorage.getItem('nutrismart_daily_foods') || '[]');
}

function saveDailyFoodLog(log) {
    localStorage.setItem('nutrismart_daily_foods', JSON.stringify(log));
}

function hitungTotalNutrisi(log) {
    return log.reduce((acc, item) => {
        acc.kalori += (parseFloat(item.calories) || 0) * (parseFloat(item.multiplier) || 1);
        acc.lemak += (parseFloat(item.lemak) || 0) * (parseFloat(item.multiplier) || 1);
        acc.karbo += (parseFloat(item.carbs) || 0) * (parseFloat(item.multiplier) || 1);
        acc.protein += (parseFloat(item.protein) || 0) * (parseFloat(item.multiplier) || 1);
        return acc;
    }, { kalori: 0, lemak: 0, karbo: 0, protein: 0 });
}

function renderDailyLogAndMetrics(showModalOnOverLimit = false) {
    const log = getDailyFoodLog();
    const totals = hitungTotalNutrisi(log);
    const tbody = document.getElementById('food-log-tbody');
    const emptyState = document.getElementById('empty-log-state');
    const activeTargets = getActiveNutritionTargets();

    // 1. Render Tabel Log Makanan
    if (tbody) {
        tbody.innerHTML = '';
        if (log.length === 0) {
            if (emptyState) emptyState.style.display = 'block';
        } else {
            if (emptyState) emptyState.style.display = 'none';
            log.forEach((item, index) => {
                const tr = document.createElement('tr');
                const mult = parseFloat(item.multiplier) || 1;
                const calItem = Math.round((parseFloat(item.calories) || 0) * mult);
                const fatItem = ((parseFloat(item.lemak) || 0) * mult).toFixed(1);
                const carbItem = ((parseFloat(item.carbs) || 0) * mult).toFixed(1);
                const protItem = ((parseFloat(item.protein) || 0) * mult).toFixed(1);
                
                let mealClass = 'sarapan';
                if (item.waktu === 'Makan Siang') mealClass = 'siang';
                else if (item.waktu === 'Makan Malam') mealClass = 'malam';
                else if (item.waktu === 'Camilan') mealClass = 'camilan';

                tr.innerHTML = `
                    <td><span class="meal-badge ${mealClass}">${item.waktu || 'Umum'}</span></td>
                    <td><strong>${item.name}</strong></td>
                    <td>${item.portionText || '1 porsi'}</td>
                    <td><strong>${calItem}</strong> kkal</td>
                    <td>${fatItem}g</td>
                    <td>${carbItem}g</td>
                    <td>${protItem}g</td>
                    <td style="text-align: center;">
                        <button type="button" class="btn-del-food" title="Hapus makanan" onclick="hapusItemMakanan(${index})">
                            <i class="fa-regular fa-trash-can"></i>
                        </button>
                    </td>
                `;
                tbody.appendChild(tr);
            });
        }
    }

    // 2. Update Tampilan Angka Target pada Kartu Metrik
    const targetDisplayCal = document.getElementById('target-display-cal');
    const targetDisplayFat = document.getElementById('target-display-fat');
    const targetDisplayCarb = document.getElementById('target-display-carb');
    const targetDisplayProt = document.getElementById('target-display-prot');

    if (targetDisplayCal) targetDisplayCal.textContent = `/ ${Math.round(activeTargets.kalori).toLocaleString('id-ID')} kkal`;
    if (targetDisplayFat) targetDisplayFat.textContent = `/ ${activeTargets.lemak} g`;
    if (targetDisplayCarb) targetDisplayCarb.textContent = `/ ${activeTargets.karbo} g`;
    if (targetDisplayProt) targetDisplayProt.textContent = `/ ${activeTargets.protein} g`;

    // Update Subtitle Footer Kartu
    const targetInfoCal = document.getElementById('target-info-cal');
    const targetInfoFat = document.getElementById('target-info-fat');
    const targetInfoCarb = document.getElementById('target-info-carb');
    const targetInfoProt = document.getElementById('target-info-prot');

    const calSub = activeTargets.isCustom ? `Batas: ${Math.round(activeTargets.kalori).toLocaleString('id-ID')} kkal` : 'Batas: 2.150 kkal';
    const fatSub = activeTargets.isCustom ? `Batas: ${activeTargets.lemak}g` : 'Max Anjuran GGL: 67g';
    const carbSub = activeTargets.isCustom ? `Target: ${activeTargets.karbo}g` : 'Target: 300g';
    const protSub = activeTargets.isCustom ? `Target: ${activeTargets.protein}g` : 'Target: 65g';

    if (targetInfoCal) targetInfoCal.textContent = calSub;
    if (targetInfoFat) targetInfoFat.textContent = fatSub;
    if (targetInfoCarb) targetInfoCarb.textContent = carbSub;
    if (targetInfoProt) targetInfoProt.textContent = protSub;

    // 3. Update Nilai & Bar Dashboard Metrics Sesuai Target Aktif
    updateMetricCard('cal', totals.kalori, activeTargets.kalori, 'kkal', calSub);
    updateMetricCard('fat', totals.lemak, activeTargets.lemak, 'g', fatSub);
    updateMetricCard('carb', totals.karbo, activeTargets.karbo, 'g', carbSub);
    updateMetricCard('prot', totals.protein, activeTargets.protein, 'g', protSub);

    // 4. Evaluasi Early Warning System (EWS) Kemenkes Sesuai Target Aktif
    evaluasiEarlyWarningSystem(totals, activeTargets, showModalOnOverLimit);
}

function updateMetricCard(type, currentVal, limitVal, unit, subtitle) {
    const valEl = document.getElementById(`val-${type}`);
    const barEl = document.getElementById(`bar-${type}`);
    const percentEl = document.getElementById(`percent-${type}`);
    const badgeEl = document.getElementById(`badge-${type}`);
    const cardEl = document.getElementById(`card-${type}`);

    if (!valEl || !barEl || !percentEl || !badgeEl || !cardEl) return;

    const roundedVal = (type === 'cal') ? Math.round(currentVal) : currentVal.toFixed(1);
    valEl.textContent = roundedVal;

    const safeLimit = (limitVal && limitVal > 0) ? limitVal : 1;
    const percent = Math.round((currentVal / safeLimit) * 100);
    percentEl.textContent = `${percent}% ${type === 'fat' ? 'Batas' : 'Target'}`;

    const barWidth = Math.min(percent, 100);
    barEl.style.width = `${barWidth}%`;

    cardEl.classList.remove('over-limit', 'warning-limit');
    badgeEl.className = 'macro-status-pill';
    barEl.className = 'macro-bar-fill';

    if (currentVal > safeLimit) {
        cardEl.classList.add('over-limit');
        badgeEl.classList.add('pill-red');
        badgeEl.textContent = 'Berlebih!';
        barEl.classList.add('bar-red');
    } else if (percent >= 85) {
        cardEl.classList.add('warning-limit');
        badgeEl.classList.add('pill-yellow');
        badgeEl.textContent = 'Waspada';
        barEl.classList.add('bar-yellow');
    } else {
        badgeEl.classList.add('pill-green');
        badgeEl.textContent = 'Aman';
        barEl.classList.add('bar-green');
    }
}

function evaluasiEarlyWarningSystem(totals, targets, showModal = false) {
    const banner = document.getElementById('ews-banner');
    const iconEl = document.getElementById('ews-icon');
    const titleEl = document.getElementById('ews-title');
    const descEl = document.getElementById('ews-desc');
    const tagsEl = document.getElementById('ews-tags');

    if (!banner || !iconEl || !titleEl || !descEl || !tagsEl) return;

    const limitCal = targets.kalori;
    const limitFat = targets.lemak;
    const limitCarb = targets.karbo;

    const overCal = totals.kalori > limitCal;
    const overFat = totals.lemak > limitFat;
    const overCarb = totals.karbo > limitCarb;

    const warnCal = !overCal && totals.kalori >= (limitCal * 0.85);
    const warnFat = !overFat && totals.lemak >= (limitFat * 0.85);
    const warnCarb = !overCarb && totals.karbo >= (limitCarb * 0.85);

    let warnings = [];
    let modalMessages = [];

    if (overCal) {
        const selisih = Math.round(totals.kalori - limitCal);
        warnings.push(`⚠️ Kalori Berlebih (+${selisih} kkal)`);
        modalMessages.push(`<strong>Kalori Total (${Math.round(totals.kalori)} kkal):</strong> Melebihi target batas harian Anda (${Math.round(limitCal)} kkal). Kelebihan kalori yang tidak terbakar berisiko menumpuk sebagai <em>lemak tubuh dan memicu kenaikan berat badan</em>.`);
    }
    if (overFat) {
        const selisih = (totals.lemak - limitFat).toFixed(1);
        warnings.push(`⚠️ Lemak Melebihi Batas (+${selisih}g)`);
        modalMessages.push(`<strong>Lemak Total (${totals.lemak.toFixed(1)}g):</strong> Melebihi target batas aman harian (${limitFat}g). Konsumsi lemak jenuh/trans berlebih memicu peningkatan <em>kolesterol LDL dan risiko penyakit kardiovaskular</em>.`);
    }
    if (overCarb) {
        const selisih = (totals.karbo - limitCarb).toFixed(1);
        warnings.push(`⚠️ Karbohidrat Berlebih (+${selisih}g)`);
        modalMessages.push(`<strong>Karbohidrat (${totals.karbo.toFixed(1)}g):</strong> Melebihi target harian (${limitCarb}g). Asupan karbohidrat sederhana berlebih memicu <em>lonjakan gula darah serta risiko resistensi insulin</em>.`);
    }

    banner.className = 'ews-alert-banner fade-in';
    
    if (overCal || overFat || overCarb) {
        banner.classList.add('danger');
        iconEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation" style="color: #ef4444;"></i>';
        titleEl.textContent = 'PERINGATAN EARLY WARNING: Asupan Gizi Melebihi Batas Maksimal!';
        descEl.innerHTML = `Pola makan Anda hari ini telah melampaui batas target yang ditetapkan (${targets.isCustom ? 'Berdasarkan Perhitungan Harris-Benedict Anda' : 'Standar Kemenkes RI'}). Batasi konsumsi makanan tinggi lemak dan gula pada jadwal makan selanjutnya.`;
        
        tagsEl.style.display = 'flex';
        tagsEl.innerHTML = warnings.map(w => `<span class="ews-tag">${w}</span>`).join('');

        if (showModal) {
            tampilkanModalEws(modalMessages.join('<br><br>'));
        }
    } else if (warnCal || warnFat || warnCarb) {
        banner.classList.add('warning');
        iconEl.innerHTML = '<i class="fa-solid fa-circle-exclamation" style="color: #f59e0b;"></i>';
        titleEl.textContent = 'Status Waspada: Asupan Gizi Mendekati Batas Maksimal Harian';
        descEl.innerHTML = `Asupan gizi harian Anda sudah mencapai lebih dari 85% dari batas maksimal target (${Math.round(limitCal)} kkal). Disarankan memilih menu rendah kalori dan serat tinggi untuk waktu makan berikutnya.`;
        
        tagsEl.style.display = 'flex';
        tagsEl.innerHTML = `<span class="ews-tag" style="background:#fef3c7; color:#b45309;">⚠️ Waspada Batas Harian</span>`;
    } else {
        banner.classList.add('safe');
        iconEl.innerHTML = '<i class="fa-solid fa-shield-heart" style="color: #16a34a;"></i>';
        titleEl.textContent = 'Status Asupan Gizi: Seimbang & Aman';
        descEl.textContent = `Asupan kalori, lemak, karbohidrat, dan protein Anda hari ini masih dalam batas aman target (${Math.round(limitCal)} kkal).`;
        tagsEl.style.display = 'none';
    }
}

function tampilkanModalEws(htmlMessage) {
    const modal = document.getElementById('modal-ews-alert');
    const body = document.getElementById('modal-ews-body');
    if (modal && body) {
        body.innerHTML = htmlMessage;
        modal.style.display = 'flex';
    }
}

window.tutupModalEws = function() {
    const modal = document.getElementById('modal-ews-alert');
    if (modal) modal.style.display = 'none';
};

window.tambahMakananKeTracker = function(foodData, waktuMakan, multiplier, portionText) {
    const currentLog = getDailyFoodLog();
    
    const newItem = {
        name: foodData.name,
        waktu: waktuMakan || 'Makan Siang',
        portionText: portionText || '1 porsi',
        multiplier: parseFloat(multiplier) || 1,
        calories: parseFloat(foodData.calories) || 0,
        lemak: parseFloat(foodData.lemak) || 0,
        carbs: parseFloat(foodData.carbs) || 0,
        protein: parseFloat(foodData.protein) || 0,
        timestamp: new Date().toISOString()
    };

    currentLog.push(newItem);
    saveDailyFoodLog(currentLog);
    renderDailyLogAndMetrics(true);

    const trackerEl = document.querySelector('.tracker-wrapper');
    if (trackerEl) {
        trackerEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

window.hapusItemMakanan = function(index) {
    const currentLog = getDailyFoodLog();
    if (index >= 0 && index < currentLog.length) {
        currentLog.splice(index, 1);
        saveDailyFoodLog(currentLog);
        renderDailyLogAndMetrics(false);
    }
};

window.resetKonsumsiHarian = function() {
    if (confirm("Apakah Anda yakin ingin mereset seluruh catatan makanan dan minuman hari ini untuk memulai hari baru?")) {
        localStorage.removeItem('nutrismart_daily_foods');
        renderDailyLogAndMetrics(false);
    }
};

// ==============================================================================
// 5. PENCARIAN MAKANAN (SEARCH LOGIC & RENDERING)
// ==============================================================================

// ==============================================================================
// 5. PENCARIAN MAKANAN (LIVE SEARCH, DYNAMIC PORSI, & INSTANT TRACKING)
// ==============================================================================

let searchDebounceTimeout = null;

window.handleSearchInput = function(e) {
    clearTimeout(searchDebounceTimeout);
    const query = e.target.value.trim();
    if (query.length >= 1) {
        searchDebounceTimeout = setTimeout(() => {
            lakukanPencarian(query);
        }, 200);
    } else {
        const section = document.getElementById('hasil-pencarian-section');
        if (section) section.style.display = 'none';
    }
};

window.handleSearchSubmit = function(e) {
    e.preventDefault();
    const input = document.getElementById('input-pencarian');
    if (!input) return;
    const query = input.value.trim();
    if (query) {
        lakukanPencarian(query);
    }
};

window.quickSearch = function(keyword) {
    const input = document.getElementById('input-pencarian');
    if (input) input.value = keyword;
    lakukanPencarian(keyword);
};

// Fungsi Toast Notifikasi
function showToast(message) {
    const toast = document.getElementById('nutri-toast');
    const msgEl = document.getElementById('toast-message');
    if (toast && msgEl) {
        msgEl.textContent = message;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3200);
    }
}

async function lakukanPencarian(query) {
    const section = document.getElementById('hasil-pencarian-section');
    const keywordDisplay = document.getElementById('keyword-display');
    const countDisplay = document.getElementById('result-count');
    const grid = document.getElementById('food-cards-grid');

    if (!section || !grid) return;

    section.style.display = 'block';
    keywordDisplay.textContent = query;
    grid.innerHTML = '<div class="loading-text"><i class="fa-solid fa-spinner fa-spin"></i> Mencari dalam Database DBMP RSCM & NutriSmart...</div>';

    // 1. Ambil seluruh data dari Database DBMP RSCM + Local Custom Foods
    const fullDB = getFullFoodDatabase();
    const qLower = query.toLowerCase();
    
    let results = fullDB.filter(f => 
        f.name.toLowerCase().includes(qLower) || 
        (f.golongan && f.golongan.toLowerCase().includes(qLower))
    );

    // 2. Fetch data dari API MySQL PHP jika tersedia
    try {
        const response = await fetch(`api.php?q=${encodeURIComponent(query)}`);
        if (response.ok) {
            const apiData = await response.json();
            if (Array.isArray(apiData) && apiData.length > 0) {
                const existingNames = new Set(results.map(r => r.name.toLowerCase()));
                apiData.forEach(item => {
                    if (!existingNames.has(item.name.toLowerCase())) {
                        results.push({
                            name: item.name,
                            portion: item.portion || "1 porsi (100g)",
                            calories: parseFloat(item.calories) || 0,
                            lemak: parseFloat(item.lemak) || 0,
                            carbs: parseFloat(item.carbs) || 0,
                            protein: parseFloat(item.protein) || 0,
                            golongan: item.golongan || "Database MySQL"
                        });
                    }
                });
            }
        }
    } catch (err) {
        // Mode offline / Live server
    }

    countDisplay.textContent = `(${results.length} ditemukan)`;

    if (results.length === 0) {
        grid.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; background: #fff; border-radius: 12px; border: 1px dashed #cbd5e1;">
                <i class="fa-solid fa-utensils" style="font-size: 32px; color: #94a3b8; margin-bottom: 10px;"></i>
                <p style="color: #64748b; font-size: 15px; margin-bottom: 14px;">Makanan / minuman "<strong>${query}</strong>" belum ada di database.</p>
                <button type="button" class="btn btn-primary" onclick="bukaModalManual('${query.replace(/'/g, "\\'")}')">
                    <i class="fa-solid fa-plus-circle"></i> Masukan Makanan atau Minuman Baru
                </button>
            </div>
        `;
        return;
    }

    grid.innerHTML = '';
    results.forEach((food, idx) => {
        const card = document.createElement('div');
        card.className = 'food-result-card';
        
        const foodJson = JSON.stringify(food).replace(/"/g, '&quot;');
        const tagGolongan = food.golongan ? `<span style="font-size: 11px; color: #0284c7; display: block; margin-top: 2px;">${food.golongan}</span>` : '';

        card.innerHTML = `
            <div>
                <div class="food-card-top">
                    <div>
                        <h4 class="food-card-title">${food.name}</h4>
                        ${tagGolongan}
                    </div>
                    <span class="food-card-portion-tag">${food.portion || '1 porsi'}</span>
                </div>
                
                <div class="food-macro-pills">
                    <div class="macro-pill cal">
                        <span>Kalori</span>
                        <strong id="card-cal-${idx}">${Math.round(food.calories)} kkal</strong>
                    </div>
                    <div class="macro-pill">
                        <span>Protein</span>
                        <strong id="card-prot-${idx}" style="color: #0284c7;">${food.protein}g</strong>
                    </div>
                    <div class="macro-pill">
                        <span>Karbo</span>
                        <strong id="card-carb-${idx}" style="color: #ea580c;">${food.carbs}g</strong>
                    </div>
                    <div class="macro-pill">
                        <span>Lemak</span>
                        <strong id="card-fat-${idx}" style="color: #d97706;">${food.lemak}g</strong>
                    </div>
                </div>
            </div>

            <div style="background: #f8fafc; padding: 10px; border-radius: 8px; border: 1px solid #e2e8f0; margin-top: 10px;">
                <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 8px;">
                    <div>
                        <label style="font-size: 11px; color: #64748b; font-weight: 600; display: block; margin-bottom: 2px;">Waktu Makan:</label>
                        <select id="waktu-select-${idx}" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px;">
                            <option value="Sarapan">Sarapan</option>
                            <option value="Makan Siang" selected>Makan Siang</option>
                            <option value="Makan Malam">Makan Malam</option>
                            <option value="Camilan">Camilan/Minuman</option>
                        </select>
                    </div>

                    <div>
                        <label style="font-size: 11px; color: #64748b; font-weight: 600; display: block; margin-bottom: 2px;">Porsi:</label>
                        <select id="porsi-select-${idx}" onchange="handlePortionChange(${idx}, ${foodJson})" style="width: 100%; padding: 6px 8px; border: 1px solid #cbd5e1; border-radius: 6px; font-size: 12px; font-weight: 600; color: #0f172a;">
                            <option value="0.25">0.25 (Seperempat)</option>
                            <option value="0.5">0.5 (Setengah Porsi)</option>
                            <option value="0.75">0.75 (Tiga Perempat)</option>
                            <option value="1" selected>1 Porsi (Standar)</option>
                            <option value="1.25">1.25 Porsi</option>
                            <option value="1.5">1.5 Porsi (Sedang)</option>
                            <option value="2">2 Porsi (Ganda)</option>
                            <option value="3">3 Porsi (Besar)</option>
                        </select>
                    </div>
                </div>

                <button type="button" class="btn-add-food" style="width: 100%; padding: 9px;" onclick="handleAddSearchResult(${idx}, ${foodJson})">
                    <i class="fa-solid fa-plus-circle"></i> Masukkan ke Daftar Makan Hari Ini
                </button>
            </div>
        `;
        grid.appendChild(card);
    });
}

// Live update nilai makronutrisi pada kartu saat porsi diubah
window.handlePortionChange = function(idx, foodObj) {
    const porsiSelect = document.getElementById(`porsi-select-${idx}`);
    if (!porsiSelect) return;
    const mult = parseFloat(porsiSelect.value) || 1;

    const calEl = document.getElementById(`card-cal-${idx}`);
    const protEl = document.getElementById(`card-prot-${idx}`);
    const carbEl = document.getElementById(`card-carb-${idx}`);
    const fatEl = document.getElementById(`card-fat-${idx}`);

    if (calEl) calEl.textContent = `${Math.round(foodObj.calories * mult)} kkal`;
    if (protEl) protEl.textContent = `${((foodObj.protein || 0) * mult).toFixed(1)}g`;
    if (carbEl) carbEl.textContent = `${((foodObj.carbs || 0) * mult).toFixed(1)}g`;
    if (fatEl) fatEl.textContent = `${((foodObj.lemak || 0) * mult).toFixed(1)}g`;
};

window.handleAddSearchResult = function(idx, foodObj) {
    const waktuSelect = document.getElementById(`waktu-select-${idx}`);
    const porsiSelect = document.getElementById(`porsi-select-${idx}`);

    const waktu = waktuSelect ? waktuSelect.value : 'Makan Siang';
    const multiplier = porsiSelect ? parseFloat(porsiSelect.value) : 1;
    const portionText = `${multiplier}x (${foodObj.portion || '1 porsi'})`;

    tambahMakananKeTracker(foodObj, waktu, multiplier, portionText);
    showToast(`✅ "${foodObj.name}" (${portionText}) berhasil dicatat ke menu hari ini!`);
};

// ==============================================================================
// 6. MODAL INPUT "MASUKAN MAKANAN ATAU MINUMAN BARU" KE DATABASE
// ==============================================================================

window.bukaModalManual = function(defaultName = '') {
    const modal = document.getElementById('modal-manual-food');
    const inputNama = document.getElementById('manual-nama');
    if (inputNama && defaultName) inputNama.value = defaultName;
    if (modal) modal.style.display = 'flex';
};

window.tutupModalManual = function() {
    const modal = document.getElementById('modal-manual-food');
    if (modal) modal.style.display = 'none';
};

window.handleManualFoodSubmit = async function(e) {
    e.preventDefault();
    const nama = document.getElementById('manual-nama').value.trim();
    const waktu = document.getElementById('manual-waktu').value;
    const porsi = document.getElementById('manual-porsi').value.trim() || '1 porsi (100g)';
    const cal = parseFloat(document.getElementById('manual-cal').value) || 0;
    const fat = parseFloat(document.getElementById('manual-fat').value) || 0;
    const carb = parseFloat(document.getElementById('manual-carb').value) || 0;
    const prot = parseFloat(document.getElementById('manual-prot').value) || 0;

    if (!nama) {
        alert("Harap masukkan nama makanan atau minuman.");
        return;
    }

    const foodData = {
        name: nama,
        portion: porsi,
        calories: cal,
        lemak: fat,
        carbs: carb,
        protein: prot,
        golongan: "Input Pengguna (Database)"
    };

    // 1. Simpan otomatis ke Database
    await simpanMakananKeDatabase(foodData);

    // 2. Tambah langsung ke tracker harian
    tambahMakananKeTracker(foodData, waktu, 1, porsi);

    // 3. Tutup modal & reset form
    tutupModalManual();
    document.getElementById('form-manual-food').reset();

    // 4. Tampilkan pesan konfirmasi & Toast
    showToast(`✅ "${nama}" berhasil disimpan ke Database NutriSmart!`);

    // 5. Muat ulang hasil pencarian agar makanan baru langsung tampil jika sedang dicari
    const searchInput = document.getElementById('input-pencarian');
    if (searchInput && searchInput.value.trim()) {
        lakukanPencarian(searchInput.value.trim());
    }
};