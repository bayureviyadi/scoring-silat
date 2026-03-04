const firebaseConfig = { 
    apiKey: "AIzaSyA3j2oiLNm2u6p5KiO1aNv-SqGq97Vul4s", 
    databaseURL: "https://silat-scoring-a3f53-default-rtdb.firebaseio.com", 
    projectId: "silat-scoring-a3f53" 
};
if (!firebase.apps.length) firebase.initializeApp(firebaseConfig);
const db = firebase.database();

let currentRound = 1;
let timerRunning = false;
let timeLeft = 0;

// --- THEME LOGIC ---
const themes = ['standard', 'night', 'sporty', 'olympic'];
let themeIdx = themes.indexOf(localStorage.getItem('dewan-theme') || 'standard');
function cycleTheme() {
    themeIdx = (themeIdx + 1) % themes.length;
    const newTheme = themes[themeIdx];
    document.body.setAttribute('data-theme', newTheme);
    localStorage.setItem('dewan-theme', newTheme);
}
document.body.setAttribute('data-theme', themes[themeIdx]);

// --- GENERATE JURI STATUS BOXES ---
['Biru', 'Merah'].forEach(s => {
    const g = document.getElementById('grid' + s);
    if(g) {
        g.innerHTML = '';
        for(let j=1; j<=3; j++) g.innerHTML += `<div id="box-${s}-pukul-${j}" class="juri-box">J${j} P</div>`;
        for(let j=1; j<=3; j++) g.innerHTML += `<div id="box-${s}-tendang-${j}" class="juri-box">J${j} T</div>`;
    }
});

function flashJuriDewan(juriId, sudut, aksi) {
    const id = `box-${sudut}-${aksi}-${juriId}`;
    const el = document.getElementById(id);
    if (!el) return;
    const activeClass = (sudut === 'Biru') ? 'active-blue' : 'active-red';
    el.classList.add(activeClass);
    setTimeout(() => el.classList.remove(activeClass), 1000);
}

// --- 1. LISTENER KHUSUS ANIMASI (LOG BARU) ---
// Menggunakan child_added agar lampu HANYA menyala saat ada klik baru
db.ref('log_wasit').limitToLast(1).on('child_added', snap => {
    const d = snap.val();
    if (!d) return;

    // Filter: Hanya jalankan animasi jika data baru saja masuk (toleransi 3 detik)
    // Ini mencegah lampu menyala semua saat halaman baru dibuka (load data lama)
    const sekarang = Date.now();
    const waktuData = d.waktu || 0;
    if (sekarang - waktuData < 3000) {
        flashJuriDewan(d.wasit, d.sudut, d.aksi);
    }
});

// --- 2. LISTENER DATA UTAMA (SCORE & INFO) ---
db.ref().on('value', snap => {
    const data = snap.val();
    if (!data) return;

    // A. Update Informasi Pertandingan & Timer
    const d = data.match_info || {};
    document.getElementById('nameBiru').innerText = d.namaBiru || '-';
    document.getElementById('teamBiru').innerText = d.timBiru || 'BIRU';
    document.getElementById('nameMerah').innerText = d.namaMerah || '-';
    document.getElementById('teamMerah').innerText = d.timMerah || 'MERAH';
    document.getElementById('partaiDisp').innerText = "PARTAI " + (d.partai || "-");
    document.getElementById('kategoriDisp').innerText = d.kategori || "KATEGORI";
    document.getElementById('kelasDisp').innerText = d.kelas || "KELAS";

    const s = data.match_status || {};
    currentRound = s.round || 1;
    timeLeft = s.timeLeft || 0;
    timerRunning = s.isRunning || false;
    let min = Math.floor(timeLeft/60), sec = timeLeft%60;
    document.getElementById('timerDisp').innerText = `${min}:${sec.toString().padStart(2,'0')}`;
    
    [1,2,3].forEach(n => {
        const rb = document.getElementById('rb'+n);
        if(rb) rb.classList.toggle('active', currentRound == n);
    });

    // B. Hitung Statistik & Skor Otomatis (Tanpa flash lampu di sini)
    updateStatsAndButtons(data.log_wasit || {}, data.log_dewan || {});
});

// --- LOGIKA UTAMA: HITUNG ULANG SEMUA BERDASARKAN TABEL ---
function updateStatsAndButtons(wasitLogs, dewanLogs) {
    const stats = {
        Biru: { pukul: 0, tendang: 0, Jatuhan: 0, BN1: 0, BN2: 0, T1: 0, T2: 0, P1: 0, P2: 0, P3: 0 },
        Merah: { pukul: 0, tendang: 0, Jatuhan: 0, BN1: 0, BN2: 0, T1: 0, T2: 0, P1: 0, P2: 0, P3: 0 }
    };

    const clusters = { Biru: { pukul: [], tendang: [] }, Merah: { pukul: [], tendang: [] } };
    Object.values(wasitLogs).forEach(log => {
        const { sudut, aksi, wasit, waktu } = log;
        if (aksi !== 'pukul' && aksi !== 'tendang') return;

        let found = false;
        for (let group of clusters[sudut][aksi]) {
            if (Math.abs(waktu - group.startTime) <= 2000) {
                if (!group.juriList.includes(wasit)) group.juriList.push(wasit);
                found = true; break;
            }
        }
        if (!found) clusters[sudut][aksi].push({ startTime: waktu, juriList: [wasit] });
    });

    for (let s in clusters) {
        for (let a in clusters[s]) {
            stats[s][a] = clusters[s][a].filter(g => g.juriList.length >= 2).length;
        }
    }

    Object.values(dewanLogs).forEach(d => {
        if(stats[d.sudut] && d.aksi !== 'pukul' && d.aksi !== 'tendang') {
            stats[d.sudut][d.aksi]++; 
        }
    });

    const finalScore = { Biru: 0, Merah: 0 };
    ['Biru', 'Merah'].forEach(s => {
        finalScore[s] += (stats[s].pukul * 1);
        finalScore[s] += (stats[s].tendang * 2);
        finalScore[s] += (stats[s].Jatuhan * 3);
        finalScore[s] -= (stats[s].T1 * 1);
        finalScore[s] -= (stats[s].T2 * 2);
        finalScore[s] -= (stats[s].P1 * 5);
        finalScore[s] -= (stats[s].P2 * 10);
        
        document.getElementById(`score${s}`).innerText = finalScore[s];
        db.ref(`score/${s}`).set(finalScore[s]);
        
        for(let aks in stats[s]) {
            const el = document.getElementById(`stat-${s}-${aks}`);
            if(el) el.innerText = stats[s][aks];
            
            if(aks === 'BN1' || aks === 'BN2') {
                const btn = document.getElementById(`btn-${s}-${aks}`);
                if(btn) {
                    if(stats[s][aks] > 0) {
                        btn.classList.add('disabled-binaan');
                        btn.onclick = null;
                    } else {
                        btn.classList.remove('disabled-binaan');
                        btn.onclick = () => inputDewan(s, aks, 0);
                    }
                }
            }
        }
    });
}

function inputDewan(sudut, aksi, poin) {
    if (timeLeft <= 0) { alert("WAKTU HABIS!"); return; }
    db.ref('log_dewan').push({
        sudut: sudut, aksi: aksi, poin: poin, ronde: currentRound,
        waktu: firebase.database.ServerValue.TIMESTAMP
    });
}

function hapusTerakhir(sudut) {
    if(!confirm(`UNDO AKSI TERAKHIR ${sudut}?`)) return;
    db.ref('log_dewan').orderByChild('sudut').equalTo(sudut).limitToLast(1).once('value', snap => {
        snap.forEach(child => child.ref.remove());
    });
}