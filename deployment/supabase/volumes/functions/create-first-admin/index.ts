import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface CreateFirstAdminRequest {
  email: string;
  last_name: string;
  first_name: string;
  middle_name?: string;
  password: string;
}

// Validate required environment variables on startup
const requiredEnvVars = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "RESEND_API_KEY", "APP_URL", "EMAIL_FROM"];
for (const envVar of requiredEnvVars) {
  if (!Deno.env.get(envVar)) {
    throw new Error(`Missing required environment variable: ${envVar}`);
  }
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

    const resend = new Resend(Deno.env.get("RESEND_API_KEY")!);

    // Check if any admin already exists
    const { data: existingAdmins, error: checkError } = await supabaseAdmin
      .from("profiles")
      .select("id")
      .eq("role", "admin")
      .limit(1);

    if (checkError) throw checkError;

    if (existingAdmins && existingAdmins.length > 0) {
      return new Response(
        JSON.stringify({ 
          error: "Администратор уже существует. Используйте обычный вход или создайте через админку." 
        }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    const { email, last_name, first_name, middle_name, password }: CreateFirstAdminRequest = await req.json();

    if (!email || !last_name || !first_name || !password) {
      throw new Error("Все обязательные поля должны быть заполнены");
    }

    const fullName = `${first_name} ${last_name}`.trim();

    // Create first admin user
    const { data: authData, error: createError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        last_name,
        first_name,
        middle_name,
      },
    });

    if (createError) throw createError;

    // Create profile with admin role
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authData.user.id,
        email,
        last_name,
        first_name,
        middle_name: middle_name || null,
        role: "admin",
      });

    if (profileError) throw profileError;

    // Send welcome email
    try {
      await resend.emails.send({
        from: Deno.env.get("EMAIL_FROM")!,
        to: [email],
        subject: "Добро пожаловать в China Portal Admin!",
        html: `
          <h1>Добро пожаловать, ${fullName}!</h1>
          <p>Вы успешно созданы как первый администратор China Portal.</p>
          <p><strong>Ваши учетные данные:</strong></p>
          <ul>
            <li><strong>Email:</strong> ${email}</li>
            <li><strong>Пароль:</strong> Тот, который вы указали при регистрации</li>
          </ul>
          <p>Войдите в админ-панель по адресу: <a href="${Deno.env.get("APP_URL")!}/admin/login">${Deno.env.get("APP_URL")!}/admin/login</a></p>
          <p>С уважением,<br>Команда China Portal</p>
        `,
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        user_id: authData.user.id,
        message: "Первый администратор успешно создан!",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in create-first-admin function:", error);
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
