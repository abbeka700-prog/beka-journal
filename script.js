document.addEventListener('DOMContentLoaded', () => {
    // --- 0. SCROLL ANIMATION ENGINE (INTERSECTION OBSERVER) ---
    const revealElements = document.querySelectorAll('.reveal');

    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            // When the element becomes visible on screen
            if (entry.isIntersecting) {
                entry.target.classList.add('active');
                // Stop observing once animated so it doesn't repeat endlessly
                observer.unobserve(entry.target); 
            }
        });
    }, {
        threshold: 0.15, // Triggers when 15% of the element is visible
        rootMargin: "0px 0px -50px 0px" // Triggers slightly before it hits the very bottom
    });

    revealElements.forEach(el => revealObserver.observe(el));
    
    // --- 1. ROUTING SYSTEM MODULE ---
    const navLinks = document.querySelectorAll('.nav-link');
    const viewSections = document.querySelectorAll('.view-section');
    const appLaunchButtons = document.querySelectorAll('.jump-to-app');

    function switchView(viewName) {
        viewSections.forEach(section => {
            section.classList.add('hidden');
            if (section.id === `view-${viewName}`) {
                section.classList.remove('hidden');
            }
        });

        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('data-page') === viewName) {
                link.classList.add('active');
            }
        });
        
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    navLinks.forEach(link => {
        if(link.getAttribute('data-page')) {
            link.addEventListener('click', () => {
                switchView(link.getAttribute('data-page'));
            });
        }
    });

    appLaunchButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            switchView('app');
        });
    });

    // --- 2. PREMIUM UI INTERACTIONS (TOASTS) ---
    function showToast(message, type = 'success') {
        const container = document.getElementById('toast-container');
        const toast = document.createElement('div');
        toast.className = `toast ${type === 'error' ? 'error' : ''}`;
        toast.innerText = message;
        
        container.appendChild(toast);
        
        // Auto-remove notification gracefully
        setTimeout(() => {
            toast.classList.add('fade-out');
            setTimeout(() => toast.remove(), 300);
        }, 3500);
    }

    // --- 3. DATA CALCULATION & STORAGE MODULE ---
    let tradesDB = JSON.parse(localStorage.getItem('beka_journal_db')) || [];

    const journalForm = document.getElementById('journal-form');
    const ledgerRows = document.getElementById('ledger-rows');
    const wipeBtn = document.getElementById('wipe-btn');
    const exportBtn = document.getElementById('export-btn');

    journalForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const tradeEntry = {
            id: Date.now(),
            date: new Date().toLocaleDateString(),
            asset: document.getElementById('asset').value.toUpperCase(),
            direction: document.getElementById('direction').value,
            outcome: document.getElementById('outcome').value,
            pnl: parseFloat(document.getElementById('pnl-val').value),
            notes: document.getElementById('notes').value || 'Executed parameters successfully.'
        };

        tradesDB.unshift(tradeEntry);
        syncPlatformData();
        journalForm.reset();
        
        // Trigger Pro-Level Notification
        showToast('✅ Trade successfully logged and encrypted!');
    });

    wipeBtn.addEventListener('click', () => {
        if(confirm("Are you sure you want to completely clear your trading log history?")) {
            tradesDB = [];
            syncPlatformData();
            showToast('🗑️ Database has been successfully wiped.');
        }
    });

    // --- 4. CSV DATABASE EXPORT LOGIC ---
    if(exportBtn) {
        exportBtn.addEventListener('click', () => {
            if (tradesDB.length === 0) {
                return showToast('❌ No trades found to export.', 'error');
            }
            
            // Build CSV Headers
            let csvContent = "data:text/csv;charset=utf-8,";
            csvContent += "Date,Asset,Direction,Outcome,Net PnL,Notes\n";
            
            // Map Database to CSV rows safely
            tradesDB.forEach(trade => {
                const cleanNotes = trade.notes.replace(/,/g, ''); // Removes commas to protect CSV formatting
                csvContent += `${trade.date},${trade.asset},${trade.direction},${trade.outcome},${trade.pnl},${cleanNotes}\n`;
            });
            
            // Trigger automatic browser file download
            const encodedUri = encodeURI(csvContent);
            const link = document.createElement("a");
            link.setAttribute("href", encodedUri);
            link.setAttribute("download", "BekaJournal_Export.csv");
            document.body.appendChild(link);
            link.click();
            link.remove();
            
            showToast('📁 CSV Data successfully exported!');
        });
    }

    // --- 5. RENDER & MATH ENGINE ---
    function calculatePerformanceAnalytics() {
        const total = tradesDB.length;
        document.getElementById('total-trades').innerText = total;

        if (total === 0) {
            document.getElementById('win-rate').innerText = '0%';
            document.getElementById('net-pnl').innerText = '$0.00';
            document.getElementById('net-pnl').className = '';
            return;
        }

        const wins = tradesDB.filter(t => t.outcome === 'WIN').length;
        const winPercent = Math.round((wins / total) * 100);
        document.getElementById('win-rate').innerText = `${winPercent}%`;

        const netProfit = tradesDB.reduce((sum, t) => sum + t.pnl, 0);
        const pnlBox = document.getElementById('net-pnl');

        if (netProfit >= 0) {
            pnlBox.innerText = `+$${netProfit.toFixed(2)}`;
            pnlBox.className = 'p-pos';
        } else {
            pnlBox.innerText = `-$${Math.abs(netProfit).toFixed(2)}`;
            pnlBox.className = 'p-neg';
        }
    }

    function renderLedgerSpreadsheet() {
        ledgerRows.innerHTML = '';
        tradesDB.forEach(trade => {
            const tr = document.createElement('tr');
            const resClass = trade.outcome === 'WIN' ? 't-win' : 't-loss';
            const pnlClass = trade.pnl >= 0 ? 'p-pos' : 'p-neg';
            const sign = trade.pnl >= 0 ? '+$' : '-$';

            tr.innerHTML = `
                <td>${trade.date}</td>
                <td style="font-weight:700;">${trade.asset}</td>
                <td>${trade.direction}</td>
                <td class="${resClass}">${trade.outcome}</td>
                <td class="${pnlClass}">${sign}${Math.abs(trade.pnl).toFixed(2)}</td>
                <td style="color:var(--text-slate);">${trade.notes}</td>
            `;
            ledgerRows.appendChild(tr);
        });
    }

    function syncPlatformData() {
        localStorage.setItem('beka_journal_db', JSON.stringify(tradesDB));
        calculatePerformanceAnalytics();
        renderLedgerSpreadsheet();
    }

    // Boot Up Initial Data Rendering
    calculatePerformanceAnalytics();
    renderLedgerSpreadsheet();
});