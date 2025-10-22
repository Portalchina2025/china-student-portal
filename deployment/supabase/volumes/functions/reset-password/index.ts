import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface ResetPasswordRequest {
  email: string;
  requiredRole?: "admin" | "student"; // Optional: to restrict by role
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

    const { email, requiredRole }: ResetPasswordRequest = await req.json();

    if (!email) {
      return new Response(
        JSON.stringify({ error: "Email обязателен" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Check if user exists and get their profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("id, email, role, first_name, last_name")
      .eq("email", email)
      .single();

    if (profileError || !profile) {
      // Don't reveal if user exists or not for security
      return new Response(
        JSON.stringify({
          success: true,
          message: "Если пользователь с таким email существует, ему будет отправлено письмо для восстановления пароля",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Check role if required
    if (requiredRole && profile.role !== requiredRole) {
      // Don't reveal role mismatch for security
      return new Response(
        JSON.stringify({
          success: true,
          message: "Если пользователь с таким email существует, ему будет отправлено письмо для восстановления пароля",
        }),
        {
          status: 200,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Generate password reset link using Supabase Admin API
    const appUrl = Deno.env.get("APP_URL")!;
    const redirectTo = profile.role === "admin"
      ? `${appUrl}/reset-password?type=admin`
      : `${appUrl}/reset-password?type=student`;

    const { data: resetData, error: resetError } = await supabaseAdmin.auth.admin.generateLink({
      type: "recovery",
      email: email,
      options: {
        redirectTo: redirectTo,
      }
    });

    if (resetError || !resetData) {
      console.error("Failed to generate reset link:", resetError);
      throw new Error("Не удалось создать ссылку для восстановления пароля");
    }

    // Replace localhost URLs with production APP_URL
    const resetLink = resetData.properties.action_link
      .replace('http://localhost:8000', appUrl)
      .replace('http://localhost:3000', appUrl);

    const userName = profile.first_name || "Пользователь";
    const roleTitle = profile.role === "admin" ? "админ-панели" : "личного кабинета";
    const emailFrom = Deno.env.get("EMAIL_FROM")!;

    // Send email with reset link
    const emailResult = await resend.emails.send({
      from: emailFrom,
      to: email,
      subject: "Восстановление пароля China Portal",
      html: `
        <h2>Здравствуйте, ${userName}!</h2>
        <p>Вы запросили восстановление пароля для доступа к ${roleTitle} China Portal.</p>
        <p>Для установки нового пароля перейдите по ссылке:</p>
        <p>
          <a href="${resetLink}"
             style="display: inline-block; padding: 12px 24px; background-color: #007bff; color: white; text-decoration: none; border-radius: 5px;">
            Восстановить пароль
          </a>
        </p>
        <p>Или скопируйте ссылку в браузер:</p>
        <p style="word-break: break-all; color: #666;">${resetLink}</p>
        <p><strong>Важно:</strong> Ссылка действительна в течение 1 часа.</p>
        <p>Если вы не запрашивали восстановление пароля, просто проигнорируйте это письмо.</p>
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #eee;">
        <p style="color: #666; font-size: 12px;">
          China Students Portal<br>
          <a href="https://t.me/portalchina_support">Техническая поддержка</a>
        </p>
      `,
    });

    if (emailResult.error) {
      console.error("Failed to send email via Resend:", emailResult.error);
      throw new Error("Не удалось отправить письмо");
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Письмо для восстановления пароля отправлено на указанный email",
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Неизвестная ошибка";
    console.error("Error in reset-password function:", errorMessage);

    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
