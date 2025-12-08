import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

interface UpdateEmailRequest {
  studentId: string;
  newEmail: string;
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
    const emailFrom = Deno.env.get("EMAIL_FROM")!;
    const appUrl = Deno.env.get("APP_URL")!;

    // Verify admin authorization
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("Необходима авторизация");
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabaseAdmin.auth.getUser(token);

    if (authError || !user) {
      throw new Error("Неверный токен авторизации");
    }

    // Check if user is admin
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      throw new Error("Недостаточно прав");
    }

    const { studentId, newEmail }: UpdateEmailRequest = await req.json();

    if (!studentId || !newEmail) {
      throw new Error("Не указан ID студента или новый email");
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      throw new Error("Неверный формат email");
    }

    // Get current student data
    const { data: student } = await supabaseAdmin
      .from("profiles")
      .select("first_name, last_name, email")
      .eq("id", studentId)
      .single();

    if (!student) {
      throw new Error("Студент не найден");
    }

    const oldEmail = student.email;
    const studentName = `${student.first_name} ${student.last_name}`;

    if (oldEmail === newEmail) {
      throw new Error("Новый email совпадает с текущим");
    }

    // Update email in auth.users
    const { error: updateAuthError } = await supabaseAdmin.auth.admin.updateUserById(
      studentId,
      { email: newEmail }
    );

    if (updateAuthError) {
      throw updateAuthError;
    }

    // Update email in profiles table
    const { error: updateProfileError } = await supabaseAdmin
      .from("profiles")
      .update({ email: newEmail })
      .eq("id", studentId);

    if (updateProfileError) {
      throw updateProfileError;
    }

    // Send notification to OLD email
    const { error: oldEmailError } = await resend.emails.send({
      from: emailFrom,
      to: [oldEmail],
      subject: "Уведомление о смене email — Portal China",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a1a1a;">Уведомление о смене email</h2>
          <p>Здравствуйте, ${studentName}!</p>
          <p>Ваш email в личном кабинете <strong>Portal China</strong> был изменён администратором.</p>
          <p><strong>Старый email:</strong> ${oldEmail}</p>
          <p><strong>Новый email:</strong> ${newEmail}</p>
          <p style="color: #666;">Если вы не запрашивали это изменение, пожалуйста, свяжитесь с поддержкой.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Portal China — ваш проводник в мир образования в Китае</p>
        </div>
      `,
    });

    if (oldEmailError) {
      console.error("Failed to send email to old address:", oldEmailError);
    }

    // Send notification to NEW email
    const { error: newEmailError } = await resend.emails.send({
      from: emailFrom,
      to: [newEmail],
      subject: "Ваш email изменён — Portal China",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #1a1a1a;">Добро пожаловать!</h2>
          <p>Здравствуйте, ${studentName}!</p>
          <p>Ваш email в личном кабинете <strong>Portal China</strong> был изменён на этот адрес.</p>
          <p><strong>Новый email для входа:</strong> ${newEmail}</p>
          <p>Теперь для входа в личный кабинет используйте этот email.</p>
          <p style="margin-top: 20px;">
            <a href="${appUrl}/login" 
               style="background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px;">
              Войти в личный кабинет
            </a>
          </p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;">
          <p style="color: #999; font-size: 12px;">Portal China — ваш проводник в мир образования в Китае</p>
        </div>
      `,
    });

    if (newEmailError) {
      console.error("Failed to send email to new address:", newEmailError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: "Email успешно изменён",
        oldEmail,
        newEmail,
        emailsSent: {
          oldEmail: !oldEmailError,
          newEmail: !newEmailError,
        },
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error: any) {
    console.error("Error in update-student-email function:", error);

    let errorMessage = "Произошла ошибка при изменении email";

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
