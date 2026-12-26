"use client";

import { useEffect, useRef, useTransition } from "react";
import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { confirmDialog } from "@/components/confirm";
import { toast } from "@/components/toast";
import {
  changeOwnPassword,
  createAdmin,
  deleteAdmin,
  resetAdminPassword,
  updateAdminUsername,
  type AccountActionState,
} from "@/app/actions/accounts";

export type AdminListItem = {
  id: number;
  username: string;
  createdAtText: string;
};

const CARD = "border border-line-strong bg-surface px-4 py-4 sm:px-5";
const LABEL = "block text-[12px] text-ink-2";
const INPUT = "field mt-1 h-9 text-[13px]";

function StateMessage({ state }: { state: AccountActionState }) {
  if (!state) return null;
  if (state.error) {
    return (
      <p
        role="alert"
        className="mt-2 border border-brand/30 bg-brand-soft px-3 py-2 text-[12px] text-brand-dark"
      >
        {state.error}
      </p>
    );
  }
  if (state.success) {
    return (
      <p
        role="status"
        className="mt-2 border border-ok/25 bg-ok-soft px-3 py-2 text-[12px] text-ok"
      >
        {state.success}
      </p>
    );
  }
  return null;
}

function CreateAdminForm() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    createAdmin,
    null,
  );

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      router.refresh();
    }
  }, [state, router]);

  return (
    <section className={CARD}>
      <h2 className="text-[14px] font-semibold">新增管理员</h2>
      <p className="mt-1 text-[12px] text-ink-3">
        新账号默认与当前账号拥有相同后台权限。
      </p>
      <form ref={formRef} action={action} className="mt-3 space-y-3">
        <div>
          <label htmlFor="new-admin-username" className={LABEL}>
            用户名
          </label>
          <input
            id="new-admin-username"
            name="username"
            required
            minLength={2}
            maxLength={32}
            autoComplete="off"
            className={INPUT}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="new-admin-password" className={LABEL}>
              密码
            </label>
            <input
              id="new-admin-password"
              name="password"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="new-admin-confirm" className={LABEL}>
              确认密码
            </label>
            <input
              id="new-admin-confirm"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className={INPUT}
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="btn-primary h-9 px-4 text-[13px] disabled:opacity-60"
          >
            {pending ? "添加中…" : "新增管理员"}
          </button>
          <span className="text-[12px] text-ink-3">密码至少 8 位</span>
        </div>
        <StateMessage state={state} />
      </form>
    </section>
  );
}

function ChangeOwnPasswordForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    changeOwnPassword,
    null,
  );

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <section className={CARD}>
      <h2 className="text-[14px] font-semibold">修改我的密码</h2>
      <p className="mt-1 text-[12px] text-ink-3">
        修改后当前设备保持登录，其他设备上的登录会话会失效。
      </p>
      <form ref={formRef} action={action} className="mt-3 space-y-3">
        <div>
          <label htmlFor="own-current-password" className={LABEL}>
            当前密码
          </label>
          <input
            id="own-current-password"
            name="currentPassword"
            type="password"
            required
            autoComplete="current-password"
            className={INPUT}
          />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="own-new-password" className={LABEL}>
              新密码
            </label>
            <input
              id="own-new-password"
              name="newPassword"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className={INPUT}
            />
          </div>
          <div>
            <label htmlFor="own-confirm-password" className={LABEL}>
              确认新密码
            </label>
            <input
              id="own-confirm-password"
              name="confirmPassword"
              type="password"
              required
              minLength={8}
              maxLength={128}
              autoComplete="new-password"
              className={INPUT}
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={pending}
          className="h-9 border border-ink/30 px-4 text-[13px] transition-colors hover:border-ink disabled:opacity-60"
        >
          {pending ? "修改中…" : "修改密码"}
        </button>
        <StateMessage state={state} />
      </form>
    </section>
  );
}

function RenameForm({ admin }: { admin: AdminListItem }) {
  const router = useRouter();
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    updateAdminUsername,
    null,
  );

  useEffect(() => {
    if (state?.success) router.refresh();
  }, [state, router]);

  return (
    <form action={action} className="min-w-0">
      <input type="hidden" name="id" value={admin.id} />
      <label htmlFor={`rename-${admin.id}`} className={LABEL}>
        用户名
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={`rename-${admin.id}`}
          name="username"
          required
          minLength={2}
          maxLength={32}
          defaultValue={admin.username}
          autoComplete="off"
          className="field h-9 min-w-0 flex-1 text-[13px]"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-9 shrink-0 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink disabled:opacity-60"
        >
          {pending ? "保存中…" : "保存用户名"}
        </button>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

function ResetPasswordForm({ admin }: { admin: AdminListItem }) {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<AccountActionState, FormData>(
    resetAdminPassword,
    null,
  );

  useEffect(() => {
    if (state?.success) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="min-w-0">
      <input type="hidden" name="id" value={admin.id} />
      <span className={LABEL}>重置密码</span>
      <div className="mt-1 grid gap-2 sm:grid-cols-2">
        <input
          name="newPassword"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          placeholder="新密码（至少 8 位）"
          aria-label={`${admin.username} 的新密码`}
          className="field h-9 text-[13px]"
        />
        <input
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          maxLength={128}
          autoComplete="new-password"
          placeholder="确认新密码"
          aria-label={`确认 ${admin.username} 的新密码`}
          className="field h-9 text-[13px]"
        />
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button
          type="submit"
          disabled={pending}
          className="h-9 border border-ink/30 px-3 text-[12px] transition-colors hover:border-ink disabled:opacity-60"
        >
          {pending ? "重置中…" : "重置密码"}
        </button>
        <span className="text-[11px] text-ink-3">该账号已有登录会失效</span>
      </div>
      <StateMessage state={state} />
    </form>
  );
}

function DeleteAdminButton({
  id,
  username,
  isSelf,
}: {
  id: number;
  username: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  async function onClick() {
    const ok = await confirmDialog({
      title: "删除管理员",
      message: `确定删除管理员「${username}」？${isSelf ? "删除后你将退出登录。" : ""}`,
      confirmText: "删除",
      danger: true,
    });
    if (!ok) return;
    startTransition(async () => {
      const res = await deleteAdmin(id);
      if (!res.ok) {
        toast(res.error ?? "删除失败");
        return;
      }
      if (isSelf) {
        router.replace("/admin/login");
        return;
      }
      toast("已删除管理员");
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={pending}
      className="h-9 shrink-0 border border-brand/40 px-3 text-[12px] text-brand-dark transition-colors hover:border-brand disabled:opacity-60"
    >
      {pending ? "删除中…" : "删除"}
    </button>
  );
}

function AdminRow({
  admin,
  currentId,
}: {
  admin: AdminListItem;
  currentId: number;
}) {
  const isSelf = admin.id === currentId;
  return (
    <div className="border border-line px-3 py-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold">{admin.username}</span>
          {isSelf && <span className="tag">当前登录</span>}
          <span className="text-[12px] text-ink-3">
            #{admin.id} · 创建于 {admin.createdAtText}
          </span>
        </div>
        <DeleteAdminButton id={admin.id} username={admin.username} isSelf={isSelf} />
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <RenameForm admin={admin} />
        {isSelf ? (
          <p className="text-[12px] leading-[1.7] text-ink-3">
            当前登录账号的密码请在上方「修改我的密码」中修改。
          </p>
        ) : (
          <ResetPasswordForm admin={admin} />
        )}
      </div>
    </div>
  );
}

export function AccountsManager({
  currentId,
  admins,
}: {
  currentId: number;
  admins: AdminListItem[];
}) {
  return (
    <div className="mt-5 space-y-5">
      <div className="grid gap-5 lg:grid-cols-2">
        <CreateAdminForm />
        <ChangeOwnPasswordForm />
      </div>

      <section className={CARD}>
        <h2 className="text-[14px] font-semibold">管理员列表</h2>
        <p className="mt-1 text-[12px] text-ink-3">
          至少保留一个管理员，最后一个管理员不能删除。
        </p>
        <div className="mt-3 space-y-3">
          {admins.map((admin) => (
            <AdminRow key={admin.id} admin={admin} currentId={currentId} />
          ))}
        </div>
      </section>
    </div>
  );
}
