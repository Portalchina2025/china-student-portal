import { useParams, useNavigate } from "react-router-dom";
import Layout from "@/components/Layout";
import Transfer from "@/pages/Transfer";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function StudentTransfer() {
  const { studentId } = useParams<{ studentId: string }>();
  const navigate = useNavigate();
  const [studentName, setStudentName] = useState("");

  useEffect(() => {
    const fetchStudent = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', studentId)
        .single();
      
      if (data) {
        setStudentName(data.full_name);
      }
    };
    
    if (studentId) {
      fetchStudent();
    }
  }, [studentId]);

  return (
    <Layout
      currentPage="transfer"
      adminViewMode={{
        studentName,
        onBackToAdmin: () => navigate('/admin/students')
      }}
    >
      <Transfer />
    </Layout>
  );
}
