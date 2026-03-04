/* =========================================
   CENTRAL SECURITY SYSTEM - PENCAK SILAT
   =========================================
*/

// 1. DATA ENKRIPSI (eventsgm -> ZXZlbnRzZ20=)
const _SECRET_HASH = "ZXZlbnRzZ20="; 

// 2. PROTEKSI OTORISASI (Mencegah akses langsung via URL)
(function() {
    // Mengecek apakah kita di halaman login atau bukan
    const isLoginPage = window.location.pathname.endsWith('index.html') || 
                        window.location.pathname.split('/').pop() === '';
    
    const isAuthorized = sessionStorage.getItem('isAuthorized');

    if (!isLoginPage && isAuthorized !== 'true') {
        alert("🚨 AKSES DITOLAK!\nSilakan login untuk masuk ke sistem.");
        // Menentukan arah tendangan balik ke index.html
        const rootPath = isLoginPage ? "" : "../index.html";
        window.location.href = rootPath;
    }
})();

// 3. FUNGSI LOGIN (Gunakan ini di index.html)
function validateAccess(input) {
    // btoa() mengubah teks biasa menjadi Base64
    if (btoa(input) === _SECRET_HASH) {
        sessionStorage.setItem('isAuthorized', 'true');
        return true;
    }
    return false;
}

// 4. CEGAH KLIK KANAN
document.addEventListener('contextmenu', e => e.preventDefault());

// 5. CEGAH DEVELOPER TOOLS (F12, Ctrl+Shift+I, J, U)
document.onkeydown = function(e) {
    if (e.keyCode == 123 || 
        (e.ctrlKey && e.shiftKey && (e.keyCode == 73 || e.keyCode == 74)) || 
        (e.ctrlKey && e.keyCode == 85)) {
        return false;
    }
};

console.log("🛡️ Security Layer Active");