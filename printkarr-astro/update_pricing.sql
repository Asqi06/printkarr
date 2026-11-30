INSERT INTO pricing (id, bw, color, student_bw, student_color, print_offers, created_at, updated_at)
VALUES (1, 3.0, 6.0, 2.0, 4.5, '[]', datetime('now'), datetime('now'))
ON CONFLICT(id) DO UPDATE SET bw=3.0, color=6.0, student_bw=2.0, student_color=4.5, updated_at=datetime('now');
