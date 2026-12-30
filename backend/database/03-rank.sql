UPDATE attempts t JOIN (
 SELECT t.student,RANK() OVER (ORDER BY t.marks DESC,s.cutoff DESC) AS position_no
 FROM attempts t JOIN campusgate_student.students s ON t.student=s.id
 WHERE t.submitted IS NOT NULL
) ranked ON ranked.student=t.student SET t.merit=ranked.position_no;