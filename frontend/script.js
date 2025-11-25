function fetchData(url, callback) {
    fetch(`../api/${url}`)
        .then(response => response.json())
        .then(data => callback(data))
        .catch(error => console.error('Error:', error));
}

function populateTable(tableId, data, columns) {
    const table = document.getElementById(tableId).getElementsByTagName('tbody')[0];
    table.innerHTML = '';
    data.forEach(row => {
        const tr = document.createElement('tr');
        columns.forEach(col => {
            const td = document.createElement('td');
            td.textContent = row[col];
            tr.appendChild(td);
        });
        table.appendChild(tr);
    });
}

// PDF Generation Helper (for plans.html)
async function generateSeatingPDF(planId) {
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();

    // Fetch allocated seats data
    const response = await fetch(`../api/get_allocated_seats.php?plan_id=${planId}`);
    const data = await response.json();

    // Group by room
    const rooms = {};
    data.forEach(seat => {
        if (!rooms[seat.room_id]) {
            rooms[seat.room_id] = {
                name: seat.room_name,
                rows: seat.room_rows,
                cols: seat.room_cols,
                grid: Array.from({ length: seat.room_rows }, () => Array(seat.room_cols).fill('Empty'))
            };
        }
        const r = seat.seat_row - 1;
        const c = seat.seat_col - 1;
        rooms[seat.room_id].grid[r][c] = `${seat.full_name} (${seat.roll_no})`;
    });

    doc.setFontSize(16);
    doc.text('Exam Seating Plan', 105, 20, { align: 'center' });

    let y = 40;
    for (const roomId in rooms) {
        const room = rooms[roomId];
        if (y > 250) {
            doc.addPage();
            y = 20;
        }

        doc.setFontSize(12);
        doc.text(room.name, 14, y);
        y += 10;

        // Build AutoTable data: head with columns, body with rows
        const head = [['Row/Col', ...Array.from({ length: room.cols }, (_, i) => `Col ${i + 1}`)]];
        const body = room.grid.map((rowData, r) => [`Row ${r + 1}`, ...rowData]);

        doc.autoTable({
            startY: y,
            theme: 'grid',
            head,
            body,
            styles: { fontSize: 8, cellPadding: 2, overflow: 'linebreak' },
            headStyles: { fillColor: [200, 220, 255] },
            margin: { left: 14, right: 14 }
        });

        y = doc.lastAutoTable.finalY + 20;
    }

    doc.save(`seating_plan_${planId}.pdf`);
}