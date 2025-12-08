import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface DeleteAdminRequest {
  adminId: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Get the current user to verify they're an admin
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Необходима авторизация");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Неверный токен авторизации");
    }

    // Check if requesting user is admin
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      throw new Error("Недостаточно прав");
    }

    const { adminId }: DeleteAdminRequest = await req.json();

    if (!adminId) {
      throw new Error("Не указан ID администратора");
    }

    // Prevent self-deletion
    if (adminId === user.id) {
      throw new Error("Нельзя удалить самого себя");
    }

    // Get admin info before deletion for logging
    const { data: adminProfile } = await supabaseAdmin
      .from("profiles")
      .select("first_name, last_name, email, role")
      .eq("id", adminId)
      .single();

    if (!adminProfile) {
      throw new Error("Администратор не найден");
    }

    if (adminProfile.role !== "admin") {
      throw new Error("Пользователь не является администратором");
    }

    // Delete user from auth (this will cascade delete profile via database triggers)
    const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(adminId);

    if (deleteError) {
      throw deleteError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Администратор успешно удален",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in delete-admin function:", error);
    
    let errorMessage = "Произошла ошибка при удалении администратора";
    
    if (error.message) {
      errorMessage = error.message;
    }
    
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: error.status || 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);

