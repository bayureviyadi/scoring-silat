// Pengaturan Tema Visual
function setMode(mode) {
    document.getElementById('mainBody').className = (mode === 'default' ? '' : 'theme-' + mode);
}

const firebaseConfig = { 
    apiKey: "AIzaSyA3j2oiLNm2u6p5KiO1aNv-SqGq97Vul4s", 
    databaseURL: "https://silat-scoring-a3f53-default-rtdb.firebaseio.com", 
    projectId: "silat-scoring-a3f53" 
};

// Inisialisasi Firebase yang aman
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();

// 1. Sinkronisasi Informasi Pertandingan (Nama, Event, Babak)
db.ref('match_info').on('value', snap => {
    const d = snap.val(); 
    if(!d) return;
    document.getElementById('dispEvent').innerText = d.event || "SILAT DIGITAL";
    document.getElementById('dispBabak').innerText = d.babak || "PENYISIHAN";
    document.getElementById('dispKelas').innerText = d.kelas || "-";
    document.getElementById('dispPartai').innerText = d.partai || "0";
    document.getElementById('dispNamaBiru').innerText = d.namaBiru || "BIRU";
    document.getElementById('dispNamaMerah').innerText = d.namaMerah || "MERAH";
    document.getElementById('dispKontingenBiru').innerText = d.timBiru || "-";
    document.getElementById('dispKontingenMerah').innerText = d.timMerah || "-";
});

// 2. Sinkronisasi Timer & Ronde
db.ref('match_status').on('value', snap => {
    const d = snap.val(); 
    if(!d) return;
    let m = Math.floor(d.timeLeft / 60), s = d.timeLeft % 60;
    document.getElementById('timerDisplay').innerText = `${m}:${s.toString().padStart(2,'0')}`;
    
    // Update Indikator Ronde Aktif
    [1, 2, 3].forEach(n => {
        const rb = document.getElementById('rb' + n);
        if (rb) rb.classList.toggle('active', d.round == n);
    });
});

// 3. Sinkronisasi Skor Utama (Hasil Hitungan Dewan)
db.ref('score').on('value', snap => {
    const d = snap.val() || { Biru: 0, Merah: 0 };
    document.getElementById('scoreBiru').innerText = d.Biru;
    document.getElementById('scoreMerah').innerText = d.Merah;
});

// --- FITUR VISUAL (ANIMASI LAMPU) ---

// Lampu untuk Binaan/Jatuhan/Hukuman
function flashDewan(id, type) {
    const el = document.getElementById(id);
    if (!el) return;
    // P = Peringatan, T = Teguran, dll (Sesuaikan dengan class CSS kamu)
    let cls = type.includes('P') ? 'active-p' : 'active-t';
    el.classList.add(cls);
    setTimeout(() => el.classList.remove(cls), 5000); // Bertahan 5 detik agar terlihat penonton
}

// Lampu untuk Klik Juri (Pukulan/Tendangan)
function flashJuri(juriId, sudut, aksi) {
    const id = `box-${sudut}-${aksi}-${juriId}`;
    const el = document.getElementById(id);
    if (!el) return;
    const activeClass = sudut === 'Biru' ? 'active-blue-j' : 'active-red-j';
    el.classList.add(activeClass);
    setTimeout(() => el.classList.remove(activeClass), 1000);
}

// Listener Log Dewan untuk Trigger Animasi
db.ref('log_dewan').on('child_added', snap => {
    const d = snap.val(); 
    // Format ID biasanya: Biru-Jatuhan atau Merah-T1
    flashDewan(`${d.sudut}-${d.aksi}`, d.aksi);
});

// Listener Log Wasit untuk Trigger Lampu Juri
db.ref('log_wasit').on('child_added', snap => {
    const d = snap.val(); 
    flashJuri(d.wasit, d.sudut, d.aksi);
});