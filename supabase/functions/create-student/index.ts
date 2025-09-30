import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CreateStudentRequest {
  email: string;
  full_name: string;
  phone?: string;
  city?: string;
  birth_date?: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const resend = new Resend(Deno.env.get("RESEND_API_KEY") as string);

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

    const { email, full_name, phone, city, birth_date }: CreateStudentRequest =
      await req.json();

    // Generate random password
    const password = Math.random().toString(36).slice(-10) + 
                     Math.random().toString(36).slice(-10).toUpperCase() + 
                     "!@#";

    // Create user in Supabase Auth
    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
      },
    });

    if (createError) throw createError;

    // Create profile
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authData.user.id,
        email,
        full_name,
        phone,
        city,
        birth_date,
        role: "student",
      });

    if (profileError) throw profileError;

    // Send email with credentials
    const { error: emailError } = await resend.emails.send({
      from: "China Portal <onboarding@resend.dev>",
      to: [email],
      subject: "Добро пожаловать в China Student Portal!",
      html: `
        <h1>Добро пожаловать, ${full_name}!</h1>
        <p>Ваш аккаунт успешно создан. Используйте следующие данные для входа:</p>
        <ul>
          <li><strong>Email:</strong> ${email}</li>
          <li><strong>Пароль:</strong> ${password}</li>
        </ul>
        <p>Войдите в систему по адресу: <a href="${Deno.env.get("SUPABASE_URL")?.replace('.supabase.co', '.lovable.app') || 'https://your-app.lovable.app'}/login">${Deno.env.get("SUPABASE_URL")?.replace('.supabase.co', '.lovable.app') || 'https://your-app.lovable.app'}/login</a></p>
        <p>После первого входа рекомендуем сменить пароль.</p>
        <p>С уважением,<br>Команда China Portal</p>
      `,
    });

    if (emailError) {
      console.error("Email sending failed:", emailError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        user_id: authData.user.id,
        message: "Студент создан, email отправлен",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in create-student function:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
