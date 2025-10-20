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
  last_name: string;
  first_name: string;
  middle_name?: string;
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

    const { email, last_name, first_name, middle_name }: CreateStudentRequest =
      await req.json();

    const fullName = `${first_name} ${last_name}`.trim();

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
        last_name,
        first_name,
        middle_name,
      },
    });

    if (createError) {
      // Handle specific auth errors
      if (createError.message?.includes("already been registered") || (createError as any).code === "email_exists") {
        return new Response(
          JSON.stringify({ error: "Пользователь с таким email уже существует" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json", ...corsHeaders },
          }
        );
      }
      throw createError;
    }

    // Create profile
    const { error: profileError } = await supabaseAdmin
      .from("profiles")
      .insert({
        id: authData.user.id,
        email,
        last_name,
        first_name,
        middle_name: middle_name || null,
        role: "student",
      });

    if (profileError) {
      // Rollback: delete user from auth if profile creation failed
      console.error("Profile creation failed, rolling back user creation:", profileError);
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw new Error("Не удалось создать профиль студента");
    }

    // Send email with credentials
    const { error: emailError } = await resend.emails.send({
      from: Deno.env.get("EMAIL_FROM")!,
      to: [email],
      subject: "Добро пожаловать в China Student Portal!",
      html: `
        <h1>Добро пожаловать, ${fullName}!</h1>
        <p>Ваш аккаунт успешно создан. Используйте следующие данные для входа:</p>
        <ul>
          <li><strong>Email:</strong> ${email}</li>
          <li><strong>Пароль:</strong> ${password}</li>
        </ul>
        <p>Войдите в систему по адресу: <a href="${Deno.env.get("APP_URL")!}/login">${Deno.env.get("APP_URL")!}/login</a></p>
        <p>После первого входа рекомендуем сменить пароль.</p>
        <p>С уважением,<br>Команда China Portal</p>
      `,
    });

    if (emailError) {
      console.error("Email sending failed:", emailError);
      // Rollback: delete user and profile if email failed
      await supabaseAdmin.from("profiles").delete().eq("id", authData.user.id);
      await supabaseAdmin.auth.admin.deleteUser(authData.user.id);
      throw new Error("Не удалось отправить email с учетными данными");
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
    
    // Return user-friendly error messages
    let errorMessage = "Произошла ошибка при создании студента";
    
    if (error.message?.includes("already been registered") || error.code === "email_exists") {
      errorMessage = "Пользователь с таким email уже существует";
    } else if (error.message?.includes("Invalid email")) {
      errorMessage = "Неверный формат email";
    } else if (error.message) {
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
