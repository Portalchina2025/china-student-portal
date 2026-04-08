import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";
import { Resend } from "npm:resend@2.0.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

type NotificationEntityType =
  | "application"
  | "visa"
  | "dormitory"
  | "transfer"
  | "admission"
  | "document";

interface SendNotificationRequest {
  user_id: string;
  entity_type: NotificationEntityType;
  entity_id: string;
  title: string;
  message: string;
  link: string;
  skip_database?: boolean;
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
      throw new Error("Недостаточно прав для отправки уведомлений");
    }

    const { user_id, entity_type, entity_id, title, message, link, skip_database }: SendNotificationRequest =
      await req.json();

    // Validate required fields
    if (!user_id || !entity_type || !entity_id || !title || !message || !link) {
      return new Response(
        JSON.stringify({ error: "Отсутствуют обязательные поля" }),
        {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        }
      );
    }

    // Get student profile with name and email
    const { data: studentProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("email, first_name, last_name")
      .eq("id", user_id)
      .single();

    if (profileError || !studentProfile) {
      throw new Error("Студент не найден");
    }

    const studentName = `${studentProfile.first_name} ${studentProfile.last_name}`.trim();
    const appUrl = Deno.env.get("APP_URL")!;
    const fullLink = `${appUrl}${link}`;
    const emailFrom = Deno.env.get("EMAIL_FROM")!;

    // Create notification in database
    let notificationId: string | null = null;

    if (!skip_database) {
      const { data: notification, error: notificationError } = await supabaseAdmin
        .from("notifications")
        .insert({
          user_id,
          entity_type,
          entity_id,
          title,
          message,
          link,
          read: false,
        })
        .select("id")
        .single();

      if (notificationError) {
        console.error("Failed to create notification:", notificationError);
        throw new Error("Не удалось создать уведомление в БД");
      }

      notificationId = notification.id;
    }

    // Send email notification
    const emailBody = `
${studentProfile.first_name},

${message}

Для подробностей перейдите в личный кабинет:
${fullLink}

---
China Student Portal
https://t.me/portalchina_support
    `.trim();

    let emailSent = true;

    try {
      const emailResult = await resend.emails.send({
        from: emailFrom,
        to: studentProfile.email,
        subject: title,
        text: emailBody,
      });

      if (emailResult.error) {
        console.error("Failed to send email via Resend:", emailResult.error);
        emailSent = false;
      }
    } catch (emailError) {
      console.error("Email sending exception:", emailError);
      emailSent = false;
    }

    return new Response(
      JSON.stringify({
        success: true,
        notification_id: notificationId,
        email_sent: emailSent,
        message: skip_database
          ? (emailSent ? "Email уведомление отправлено" : "Email уведомление не доставлено")
          : (emailSent
            ? "Уведомление создано и отправлено"
            : "Уведомление создано, но email не доставлен"),
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : "Неизвестная ошибка";

    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 400,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
