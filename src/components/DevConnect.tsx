
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Bell,
  Code2,
  Compass,
  Github,
  Heart,
  Menu,
  MessageCircle,
  Search,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import {
  developers,
  me,
  mockNotifications,
  type Developer,
  type Post,
} from "@/data/mockData";
import {
  api,
  ApiError,
  type BackendPost,
  type SessionUser,
  type UserProfile,
} from "@/services/api";

type Screen =
  | "landing"
  | "home"
  | "discover"
  | "feed"
  | "profile"
  | "notifications"
  | "auth";

type RegistrationResponse = {
  user: SessionUser;
  tokens: {
    refresh: string;
    access: string;
  };
  message: string;
};

type FeedPost = Post & {
  title: string;
};

function mapBackendPost(post: BackendPost): FeedPost {
  const date = new Date(post.published_at || post.created_at);

  return {
    id: post.id,
    title: post.title,
    author: {
      id: post.author.id,
      name: post.author.full_name?.trim() || post.author.username,
      role: `@${post.author.username}`,
      location: "",
      bio: "",
      skills: [],
      avatar: post.author.avatar || "",
    },
    time: Number.isNaN(date.getTime()) ? "Recently" : date.toLocaleString(),
    content: post.excerpt || "",
    tags: post.tags.map((tag) => tag.name),
    likes: post.likes_count,
    comments: post.comments_count,
    liked: post.is_liked,
  };
}

const cx = (...values: (string | false | undefined)[]) =>
  values.filter(Boolean).join(" ");

const nav = [
  { id: "home" as const, label: "Overview", icon: Compass },
  { id: "discover" as const, label: "Discover", icon: Search },
  { id: "feed" as const, label: "Community", icon: Users },
  { id: "notifications" as const, label: "Notifications", icon: Bell },
];

function Avatar({
  user,
  size = "md",
}: {
  user: Developer;
  size?: "sm" | "md" | "lg";
}) {
  const dimensions =
    size === "sm"
      ? "h-9 w-9"
      : size === "lg"
        ? "h-16 w-16"
        : "h-11 w-11";

  if (!user.avatar) {
    const initials = user.name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");

    return (
      <div
        className={cx(
          "grid shrink-0 place-items-center rounded-full bg-[#706BFF] font-semibold text-white ring-2 ring-[#252b3c]",
          dimensions,
        )}
      >
        {initials || "?"}
      </div>
    );
  }

  return (
    <img
      src={user.avatar}
      alt={user.name}
      className={cx(
        "shrink-0 rounded-full object-cover ring-2 ring-[#252b3c]",
        dimensions,
      )}
    />
  );
}

function Brand() {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-[#706BFF] text-white">
        <Code2 size={19} />
      </span>
      <span className="text-[17px] font-bold tracking-tight text-white">
        dev<span className="text-[#a9a5ff]">connect</span>
      </span>
    </span>
  );
}

function Title({
  label,
  title,
  text,
}: {
  label: string;
  title: string;
  text: string;
}) {
  return (
    <div className="mb-6">
      <div className="mb-2 text-[10px] font-bold uppercase tracking-[.2em] text-[#aaa5ff]">
        {label}
      </div>
      <h1 className="text-3xl font-bold tracking-[-.04em] text-white">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[#9ba4b7]">{text}</p>
    </div>
  );
}

function PostCard({
  post,
  onLike,
  liking = false,
}: {
  post: FeedPost;
  onLike: (id: number) => void;
  liking?: boolean;
}) {
  return (
    <article className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-5">
      <div className="flex items-center gap-3">
        <Avatar user={post.author} />
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold text-white">
            {post.author.name}
          </div>
          <div className="text-xs text-[#858fa3]">
            {post.author.role} · {post.time}
          </div>
        </div>
        <span className="text-xs text-[#777f92]">•••</span>
      </div>

      <h3 className="mt-5 text-base font-semibold text-white">
        {post.title}
      </h3>

      <p className="mt-3 text-sm leading-7 text-[#d1d6e1]">
        {post.content}
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {post.tags.map((tag) => (
          <span key={tag} className="text-xs text-[#aaa5ff]">
            #{tag}
          </span>
        ))}
      </div>

      <div className="mt-5 flex border-t border-[#2b3244] pt-4">
        <button
          onClick={() => onLike(post.id)}
          disabled={liking}
          className={cx(
            "disabled:cursor-not-allowed disabled:opacity-50",
            "flex items-center gap-2 text-xs",
            post.liked
              ? "text-rose-400"
              : "text-[#929bad] hover:text-rose-300",
          )}
        >
          <Heart
            size={16}
            fill={post.liked ? "currentColor" : "none"}
          />
          {post.likes} likes
        </button>

        <span className="ml-6 flex items-center gap-2 text-xs text-[#929bad]">
          <MessageCircle size={16} />
          {post.comments} comments
        </span>
      </div>
    </article>
  );
}

function ProfileCard({
  user,
  onConnect,
  connected,
}: {
  user: Developer;
  onConnect: (id: number) => void;
  connected: boolean;
}) {
  return (
    <article className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-5 transition hover:-translate-y-0.5 hover:border-[#625bc0]">
      <div className="flex items-start justify-between">
        <Avatar user={user} size="lg" />
        <button
          onClick={() => onConnect(user.id)}
          className={cx(
            "rounded-lg px-3 py-2 text-xs font-semibold",
            connected
              ? "border border-[#3d4658] text-[#adb6c7]"
              : "bg-[#706BFF] text-white",
          )}
        >
          {connected ? "Connected" : "+ Connect"}
        </button>
      </div>

      <h3 className="mt-4 font-semibold text-white">{user.name}</h3>
      <p className="mt-1 text-xs text-[#abb3c3]">{user.role}</p>
      <p className="mt-3 min-h-10 text-xs leading-5 text-[#8f99ac]">
        {user.bio}
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {user.skills.map((skill) => (
          <span
            key={skill}
            className="rounded-md border border-[#343c50] bg-[#22293a] px-2 py-1 text-[10px] text-[#c2c9d7]"
          >
            {skill}
          </span>
        ))}
      </div>

      <p className="mt-4 border-t border-[#2b3244] pt-3 text-xs text-[#7f899d]">
        {user.location}
      </p>
    </article>
  );
}

export default function DevConnect() {
  const [screen, setScreen] = useState<Screen>(() => {
    const requestedScreen = window.location.hash.slice(1);

    const validScreens: Screen[] = [
      "landing",
      "home",
      "discover",
      "feed",
      "profile",
      "notifications",
      "auth",
    ];

    return validScreens.includes(requestedScreen as Screen)
      ? (requestedScreen as Screen)
      : "landing";
  });
  const [search, setSearch] = useState("");
  const [skill, setSkill] = useState("All skills");

  const [posts, setPosts] = useState<FeedPost[]>([]);
  const [feedLoading, setFeedLoading] = useState(true);
  const [feedError, setFeedError] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [likingPostIds, setLikingPostIds] = useState<number[]>([]);
  const [following, setFollowing] = useState<number[]>([4]);

  const [composerTitle, setComposerTitle] = useState("");
  const [composer, setComposer] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authError, setAuthError] = useState("");
  const [authSuccess, setAuthSuccess] = useState("");

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(null);
  const [myProfile, setMyProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileSaving, setProfileSaving] = useState(false);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarRemovalRequested, setAvatarRemovalRequested] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [isSessionLoading, setIsSessionLoading] = useState(true);

  const [edit, setEdit] = useState(false);
  const [profileName, setProfileName] = useState(me.name);
  const [profileBio, setProfileBio] = useState(me.bio);
  const [profileSkills, setProfileSkills] = useState(
    me.skills.join(", "),
  );

  const [notice, setNotice] = useState("");
  const [readAll, setReadAll] = useState(false);

  useEffect(() => {
    if (!avatarPreview) return;

    return () => {
      URL.revokeObjectURL(avatarPreview);
    };
  }, [avatarPreview]);

  useEffect(() => {
    let active = true;

    const restoreSession = async () => {
      try {
        const result = await api.getSession();

        if (!active) return;

        if (result.authenticated && result.user) {
          setSessionUser(result.user);
        } else {
          const requestedScreen = window.location.hash.slice(1) as Screen;

          const protectedScreens: Screen[] = [
            "home",
            "discover",
            "feed",
            "profile",
            "notifications",
          ];

          if (protectedScreens.includes(requestedScreen)) {
            window.history.replaceState(null, "", "#landing");
            setScreen("landing");
          }
        }
      } catch (error) {
        if (!active) return;

        console.error("Unable to restore Django session:", error);
      } finally {
        if (active) {
          setIsSessionLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const requestedScreen = window.location.hash.slice(1);

      const validScreens: Screen[] = [
        "landing",
        "home",
        "discover",
        "feed",
        "profile",
        "notifications",
        "auth",
      ];

      if (validScreens.includes(requestedScreen as Screen)) {
        setScreen(requestedScreen as Screen);
      } else {
        setScreen("landing");
      }

      setMenuOpen(false);
    };

    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  useEffect(() => {
    if (!sessionUser) {
      setMyProfile(null);
      setProfileError("");
      setProfileLoading(false);
      return;
    }

    let active = true;

    const loadMyProfile = async () => {
      setProfileLoading(true);
      setProfileError("");

      try {
        const profile = await api.getMyProfile();

        if (active) {
          setMyProfile(profile);

          setProfileName(
            [profile.first_name, profile.last_name]
              .filter(Boolean)
              .join(" "),
          );

          setProfileBio(profile.bio || "");

          setProfileSkills(
            profile.profile?.skills?.join(", ") || "",
          );
        }
      } catch (error) {
        if (!active) return;

        setMyProfile(null);
        setProfileError(
          error instanceof Error
            ? error.message
            : "Unable to load your profile.",
        );

        console.error("Unable to load Django profile:", error);
      } finally {
        if (active) {
          setProfileLoading(false);
        }
      }
    };

    void loadMyProfile();

    return () => {
      active = false;
    };
  }, [sessionUser]);

  useEffect(() => {
    let active = true;

    const loadPosts = async () => {
      setFeedLoading(true);
      setFeedError("");

      try {
        const response = await api.getPosts();

        if (active) {
          setPosts(response.results.map(mapBackendPost));
        }
      } catch (error) {
        if (active) {
          setFeedError(
            error instanceof Error
              ? error.message
              : "Unable to load community posts.",
          );
        }
      } finally {
        if (active) {
          setFeedLoading(false);
        }
      }
    };

    void loadPosts();

    return () => {
      active = false;
    };
  }, [sessionUser]);

  const filtered = useMemo(
    () =>
      developers.filter(
        (developer) =>
          `${developer.name} ${developer.role} ${developer.location} ${developer.skills.join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (skill === "All skills" ||
            developer.skills.some((item) =>
              item.toLowerCase().includes(skill.toLowerCase()),
            )),
      ),
    [search, skill],
  );

  const go = (next: Screen) => {
    window.history.pushState(null, "", `#${next}`);
    setScreen(next);
    setMenuOpen(false);
  };

  const openAuth = (mode: "login" | "register") => {
    setAuthMode(mode);
    setAuthError("");
    setAuthSuccess("");
    go("auth");
  };

  const like = async (id: number) => {
    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to like community posts.");
      return;
    }

    if (likingPostIds.includes(id)) return;

    const target = posts.find((post) => post.id === id);
    if (!target) return;

    setLikingPostIds((current) => [...current, id]);

    try {
      const response = target.liked
        ? await api.unlikePost(id)
        : await api.likePost(id);

      setPosts((current) =>
        current.map((post) =>
          post.id === id
            ? {
                ...post,
                liked: !target.liked,
                likes: response.likes_count,
              }
            : post,
        ),
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Unable to update like: ${error.message}`
          : "Unable to update like.",
      );
      window.setTimeout(() => setNotice(""), 3500);
    } finally {
      setLikingPostIds((current) =>
        current.filter((postId) => postId !== id),
      );
    }
  };

  const connect = (id: number) =>
    setFollowing((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );

  const publish = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to publish a community post.");
      return;
    }

    const title = composerTitle.trim();
    const content = composer.trim();

    if (!title || !content) return;

    setPublishing(true);
    setNotice("");

    try {
      await api.createPost({
        title,
        content,
        status: "published",
        tags: ["community"],
      });

      setComposerTitle("");
      setComposer("");

      try {
        const response = await api.getPosts();
        setPosts(response.results.map(mapBackendPost));
        setFeedError("");
        setNotice("Your post has been published.");
      } catch {
        setNotice(
          "Your post was submitted, but the feed could not be refreshed.",
        );
      }

      window.setTimeout(() => setNotice(""), 4000);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Post could not be published: ${error.message}`
          : "Post could not be published.",
      );
      window.setTimeout(() => setNotice(""), 4000);
    } finally {
      setPublishing(false);
    }
  };

  const auth = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();

    setAuthError("");
    setAuthSuccess("");
    setAuthLoading(true);

    try {
      if (authMode === "register") {
        const result = await api.request<RegistrationResponse>(
          "/users/",
          {
            method: "POST",
            body: JSON.stringify({
              username: username.trim(),
              email: email.trim(),
              password,
              password_confirm: passwordConfirm,
              first_name: firstName.trim(),
              last_name: lastName.trim(),
            }),
          },
        );

        setAuthMode("login");
        setAuthSuccess(
          result.message ||
            "Account created successfully. Sign in with your new username and password.",
        );

        setPassword("");
        setPasswordConfirm("");
        setFirstName("");
        setLastName("");
        setEmail("");

        return;
      }

      const result = await api.login(username.trim(), password);

      if (!result.authenticated || !result.user) {
        throw new Error(
          "The server did not return an authenticated user.",
        );
      }

      setSessionUser(result.user);
      setPassword("");
      setUsername("");
      setAuthSuccess("");
      go("home");
    } catch (error) {
      if (error instanceof ApiError) {
        setAuthError(error.message);
      } else if (error instanceof Error) {
        setAuthError(error.message);
      } else {
        setAuthError(
          authMode === "login"
            ? "Unable to sign in. Please try again."
            : "Unable to create your account. Please try again.",
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
      setSessionUser(null);
      setPassword("");
      setUsername("");
      go("landing");
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Logout failed: ${error.message}`
          : "Logout failed. Please try again.",
      );

      window.setTimeout(() => setNotice(""), 3500);
    }
  };

  const navItems = (
    <>
      {nav.map((item) => (
        <button
          key={item.id}
          onClick={() => go(item.id)}
          className={cx(
            "flex items-center gap-3 rounded-xl px-3 py-3 text-sm transition",
            screen === item.id
              ? "bg-[#706BFF]/15 text-[#b4b0ff]"
              : "text-[#9aa4b6] hover:bg-[#22293a] hover:text-white",
          )}
        >
          <item.icon size={17} />
          {item.label}

          {item.id === "notifications" && (
            <span className="ml-auto rounded-full bg-[#ed7288] px-1.5 py-0.5 text-[9px] text-white">
              2
            </span>
          )}
        </button>
      ))}
    </>
  );

  if (isSessionLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
        <p>Loading DevConnect...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#111520] text-[#e9edf5]">
      <header className="sticky top-0 z-30 border-b border-[#282f40] bg-[#141925]/95 backdrop-blur-xl">
        <div className="mx-auto flex h-[68px] max-w-[1440px] items-center gap-5 px-4 sm:px-7">
          <button onClick={() => go("landing")} aria-label="DevConnect home">
            <Brand />
          </button>

          {screen !== "landing" && screen !== "auth" && (
            <div className="relative hidden max-w-sm flex-1 md:block">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8791a5]"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search developers or skills"
                className="h-10 w-full rounded-xl border border-[#30374a] bg-[#1b2130] pl-9 pr-3 text-sm outline-none placeholder:text-[#778197] focus:border-[#706BFF]"
              />
            </div>
          )}

          <div className="ml-auto hidden items-center gap-1 md:flex">
            {screen !== "landing" &&
              screen !== "auth" &&
              navItems}

            {sessionUser ? (
              <button
                onClick={logout}
                className="ml-2 rounded-lg border border-[#343b4d] px-3 py-2 text-xs text-[#c5ccda] hover:text-white"
              >
                Log out
              </button>
            ) : (
              <button
                onClick={() => openAuth("login")}
                className="ml-2 rounded-lg border border-[#343b4d] px-3 py-2 text-xs text-[#c5ccda] hover:text-white"
              >
                Sign in
              </button>
            )}
          </div>

          <button
            onClick={() => setMenuOpen(!menuOpen)}
            className="ml-auto rounded-lg p-2 text-[#cad0dc] md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>

        {menuOpen && (
          <div className="absolute right-3 top-[60px] z-40 flex w-60 flex-col gap-1 rounded-xl border border-[#343b4d] bg-[#1b2130] p-2 shadow-xl md:hidden">
            {navItems}

            <button
              onClick={() => go("profile")}
              className="rounded-xl px-3 py-3 text-left text-sm text-[#aeb7c8]"
            >
              My profile
            </button>

            {sessionUser ? (
              <button
                onClick={logout}
                className="rounded-xl px-3 py-3 text-left text-sm text-[#aeb7c8]"
              >
                Log out
              </button>
            ) : (
              <button
                onClick={() => openAuth("login")}
                className="rounded-xl px-3 py-3 text-left text-sm text-[#aeb7c8]"
              >
                Sign in / Register
              </button>
            )}
          </div>
        )}
      </header>

      {screen === "landing" ? (
        <main className="mx-auto max-w-[1200px] px-5 pb-20">
          <section className="relative overflow-hidden py-20 sm:py-28">
            <div
              className="pointer-events-none absolute inset-0 opacity-70"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 78% 32%,rgba(112,107,255,.19),transparent 32%),linear-gradient(rgba(150,160,190,.045) 1px,transparent 1px),linear-gradient(90deg,rgba(150,160,190,.045) 1px,transparent 1px)",
                backgroundSize: "auto,36px 36px,36px 36px",
              }}
            />

            <div className="relative max-w-[760px]">
              <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#706BFF]/35 bg-[#706BFF]/10 px-3 py-2 text-[11px] font-semibold text-[#c0bdff]">
                <Sparkles size={14} />
                Built for people who build
              </div>

              <h1 className="text-5xl font-bold leading-[1.05] tracking-[-.055em] text-white sm:text-7xl">
                Your next great
                <br />
                collaboration{" "}
                <span className="text-[#a29dff]">starts here.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base leading-7 text-[#a5aec0] sm:text-lg">
                Meet thoughtful developers, share what you’re making, and
                find your people in a community built around the craft of
                software.
              </p>

              <div className="mt-8 flex flex-wrap gap-3">
                <button
                  onClick={() => openAuth("register")}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#706BFF] px-5 py-3.5 text-sm font-semibold text-white hover:bg-[#817bff]"
                >
                  Join the community <ArrowRight size={16} />
                </button>

                <button
                  onClick={() => go("home")}
                  className="rounded-xl border border-[#394155] bg-[#1b2130] px-5 py-3.5 text-sm font-semibold text-[#d5dae5] hover:border-[#706BFF]"
                >
                  Explore the demo
                </button>
              </div>

              <p className="mt-4 text-[11px] text-[#7d879a]">
                Frontend prototype · Sample profiles and interactions only
              </p>
            </div>

            <div className="relative mt-14 grid gap-3 sm:grid-cols-3">
              {developers.slice(0, 3).map((person, index) => (
                <div
                  key={person.id}
                  className={cx(
                    "rounded-2xl border border-[#30374a] bg-[#1a2030]/90 p-4",
                    index === 1 && "sm:translate-y-5",
                  )}
                >
                  <div className="flex items-center gap-3">
                    <Avatar user={person} />
                    <div>
                      <div className="text-sm font-semibold text-white">
                        {person.name}
                      </div>
                      <div className="mt-1 text-xs text-[#8f99ac]">
                        {person.role.split(" · ")[0]}
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 flex gap-2">
                    {person.skills.slice(0, 2).map((item) => (
                      <span
                        key={item}
                        className="rounded-md bg-[#252c3d] px-2 py-1 text-[10px] text-[#b8c0d0]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="grid gap-4 border-t border-[#292f40] py-10 sm:grid-cols-3">
            <div>
              <div className="text-2xl font-bold text-white">Build</div>
              <p className="mt-2 text-sm text-[#8f99ac]">
                Share projects, practical insights, and the lessons behind
                your work.
              </p>
            </div>

            <div>
              <div className="text-2xl font-bold text-white">Connect</div>
              <p className="mt-2 text-sm text-[#8f99ac]">
                Discover developers across roles, interests, and experience
                levels.
              </p>
            </div>

            <div>
              <div className="text-2xl font-bold text-white">Grow</div>
              <p className="mt-2 text-sm text-[#8f99ac]">
                Build meaningful professional relationships around shared
                curiosity.
              </p>
            </div>
          </section>
        </main>
      ) : screen === "auth" ? (
        <main className="mx-auto max-w-[440px] px-4 py-14">
          <div className="mb-7 text-center">
            <div className="mb-6 flex justify-center">
              <Brand />
            </div>

            <p className="text-[10px] font-bold uppercase tracking-[.2em] text-[#aaa5ff]">
              Developer community
            </p>

            <h1 className="mt-2 text-3xl font-bold text-white">
              {authMode === "login" ? "Welcome back" : "Find your people"}
            </h1>

            <p className="mt-2 text-sm text-[#939db0]">
              {authMode === "login"
                ? "Pick up where you left off."
                : "Create your DevConnect profile."}
            </p>
          </div>

          <form
            onSubmit={auth}
            className="space-y-4 rounded-2xl border border-[#2e3548] bg-[#191f2d] p-6 sm:p-8"
          >
            {authMode === "register" && (
              <>
                <label className="block text-xs text-[#c0c7d5]">
                  First name
                  <input
                    type="text"
                    required
                    maxLength={150}
                    autoComplete="given-name"
                    value={firstName}
                    onChange={(event) =>
                      setFirstName(event.target.value)
                    }
                    placeholder="First name"
                    className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
                  />
                </label>

                <label className="block text-xs text-[#c0c7d5]">
                  Last name
                  <input
                    type="text"
                    required
                    maxLength={150}
                    autoComplete="family-name"
                    value={lastName}
                    onChange={(event) =>
                      setLastName(event.target.value)
                    }
                    placeholder="Last name"
                    className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
                  />
                </label>
              </>
            )}

            <label className="block text-xs text-[#c0c7d5]">
              Username
              <input
                type="text"
                required
                autoComplete="username"
                minLength={3}
                value={username}
                onChange={(event) =>
                  setUsername(event.target.value)
                }
                placeholder="Choose a username"
                className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
              />
            </label>

            {authMode === "register" && (
              <label className="block text-xs text-[#c0c7d5]">
                Email address
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(event) =>
                    setEmail(event.target.value)
                  }
                  placeholder="you@example.com"
                  className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
                />
              </label>
            )}

            <label className="block text-xs text-[#c0c7d5]">
              Password
              <input
                type="password"
                minLength={8}
                required
                autoComplete={
                  authMode === "login"
                    ? "current-password"
                    : "new-password"
                }
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="At least 8 characters"
                className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
              />
            </label>

            {authMode === "register" && (
              <label className="block text-xs text-[#c0c7d5]">
                Confirm password
                <input
                  type="password"
                  minLength={8}
                  required
                  autoComplete="new-password"
                  value={passwordConfirm}
                  onChange={(event) =>
                    setPasswordConfirm(event.target.value)
                  }
                  placeholder="Enter your password again"
                  className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
                />
              </label>
            )}

            {authError && (
              <p
                role="alert"
                className="rounded-lg border border-amber-300/20 bg-amber-300/10 p-3 text-xs text-amber-200"
              >
                {authError}
              </p>
            )}

            {authSuccess && (
              <p
                role="status"
                className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 p-3 text-xs text-emerald-200"
              >
                {authSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="h-11 w-full rounded-lg bg-[#706BFF] text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {authLoading
                ? authMode === "login"
                  ? "Signing in..."
                  : "Creating account..."
                : authMode === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>

            <p className="text-center text-[10px] text-[#7c879b]">
              Your account is managed by the DevConnect backend.
            </p>

            <p className="text-center text-xs text-[#a6afc0]">
              {authMode === "login"
                ? "New here?"
                : "Already have an account?"}{" "}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(
                    authMode === "login" ? "register" : "login",
                  );
                  setAuthError("");
                  setAuthSuccess("");
                }}
                className="font-semibold text-[#b4b0ff]"
              >
                {authMode === "login"
                  ? "Create an account"
                  : "Sign in"}
              </button>
            </p>
          </form>
        </main>
      ) : (
        <div className="mx-auto flex max-w-[1440px] gap-7 px-4 sm:px-7">
          <aside className="sticky top-[68px] hidden h-[calc(100vh-68px)] w-56 shrink-0 flex-col border-r border-[#282f40] pr-5 pt-8 md:flex">
            <div className="mb-3 px-3 text-[10px] font-bold uppercase tracking-[.18em] text-[#758096]">
              Workspace
            </div>

            {navItems}

            <button
              onClick={() => go("profile")}
              className="mt-2 flex items-center gap-3 rounded-xl px-3 py-3 text-sm text-[#9aa4b6] hover:bg-[#22293a]"
            >
              <Code2 size={17} />
              My profile
            </button>

            <div className="mt-auto mb-6 rounded-xl border border-[#30374a] bg-[#1a2030] p-4">
              <Sparkles size={16} className="text-[#aaa5ff]" />
              <p className="mt-2 text-xs leading-5 text-[#9aa4b6]">
                Find your next collaborator. Start with a skill or a shared
                interest.
              </p>
              <button
                onClick={() => go("discover")}
                className="mt-3 text-xs font-semibold text-[#b1adff]"
              >
                Explore developers →
              </button>
            </div>
          </aside>

          <main className="min-w-0 flex-1 py-7 pb-24 lg:py-9">
            {screen === "home" && (
              <>
                <section className="mb-6 rounded-2xl border border-[#393754] bg-[#1d2132] p-6 sm:p-8">
                  <div className="text-[10px] font-bold uppercase tracking-[.17em] text-[#aaa5ff]">
                    Your developer space
                  </div>
                  <h1 className="mt-3 text-3xl font-bold tracking-tight text-white">
                    Good morning,{" "}
                    {sessionUser?.first_name || sessionUser?.username || "there"}
                    <span className="text-[#aaa5ff]">.</span>
                  </h1>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-[#9fa9bc]">
                    A good day to share what you’re building and meet someone
                    who gets it.
                  </p>
                  <button
                    onClick={() => go("discover")}
                    className="mt-5 rounded-lg bg-[#706BFF] px-4 py-2.5 text-xs font-semibold text-white"
                  >
                    Meet developers{" "}
                    <ArrowRight size={13} className="ml-1 inline" />
                  </button>
                </section>

                <div className="mb-7 grid grid-cols-3 gap-3">
                  {[
                    ["Connections", "128", "+12 this week"],
                    ["Profile views", "64", "+18% this week"],
                    ["Community posts", "12", "Keep sharing"],
                  ].map(([label, value, description]) => (
                    <div
                      key={label}
                      className="rounded-xl border border-[#2c3345] bg-[#191f2d] p-4"
                    >
                      <div className="text-[10px] text-[#8e98ab]">
                        {label}
                      </div>
                      <div className="mt-2 text-2xl font-bold text-white">
                        {value}
                      </div>
                      <div className="mt-1 text-[10px] text-emerald-400">
                        {description}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid gap-7 xl:grid-cols-[1fr_280px]">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-semibold text-white">
                        Your community
                      </h2>
                      <button
                        onClick={() => go("feed")}
                        className="text-xs text-[#aaa5ff]"
                      >
                        View all →
                      </button>
                    </div>

                    <Composer
                      title={composerTitle}
                      setTitle={setComposerTitle}
                      composer={composer}
                      setComposer={setComposer}
                      publish={publish}
                      publishing={publishing}
                      authenticated={!!sessionUser}
                      avatar={myProfile?.avatar}
                      avatarName={profileName || me.name}
                    />

                    {feedLoading && (
                      <p className="py-5 text-center text-sm text-[#929bad]">
                        Loading community posts...
                      </p>
                    )}
                    {feedError && (
                      <p role="alert" className="py-4 text-sm text-red-400">
                        {feedError}
                      </p>
                    )}
                    {!feedLoading && !feedError && posts.length === 0 && (
                      <p className="rounded-xl border border-dashed border-[#42495c] py-7 text-center text-sm text-[#929bad]">
                        No published posts yet. Be the first to share something.
                      </p>
                    )}

                    {posts.slice(0, 2).map((post) => (
                      <PostCard
                        key={post.id}
                        post={post}
                        onLike={like}
                        liking={likingPostIds.includes(post.id)}
                      />
                    ))}
                  </div>

                  <aside className="rounded-2xl border border-[#2c3345] bg-[#191f2d] p-5">
                    <div className="flex justify-between">
                      <h2 className="text-sm font-semibold text-white">
                        Suggested developers
                      </h2>
                      <button
                        onClick={() => go("discover")}
                        className="text-[10px] text-[#aaa5ff]"
                      >
                        All
                      </button>
                    </div>

                    <div className="mt-5 space-y-4">
                      {developers.slice(0, 3).map((developer) => (
                        <div
                          key={developer.id}
                          className="flex items-center gap-3"
                        >
                          <Avatar user={developer} size="sm" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-white">
                              {developer.name}
                            </p>
                            <p className="truncate text-[10px] text-[#858fa3]">
                              {developer.role.split(" · ")[0]}
                            </p>
                          </div>
                          <button
                            onClick={() => connect(developer.id)}
                            className="text-xs text-[#aaa5ff]"
                          >
                            {following.includes(developer.id) ? "✓" : "+"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </aside>
                </div>
              </>
            )}

            {screen === "discover" && (
              <>
                <Title
                  label="Find your people"
                  title="Discover developers"
                  text="Meet builders who share your curiosity and craft."
                />

                <div className="mb-6 flex flex-col gap-3 sm:flex-row">
                  <div className="relative flex-1 md:hidden">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8791a5]"
                    />
                    <input
                      value={search}
                      onChange={(event) =>
                        setSearch(event.target.value)
                      }
                      placeholder="Search developers or skills"
                      className="h-11 w-full rounded-xl border border-[#30374a] bg-[#1b2130] pl-9 text-sm outline-none"
                    />
                  </div>

                  <select
                    value={skill}
                    onChange={(event) => setSkill(event.target.value)}
                    aria-label="Filter by skill"
                    className="h-11 rounded-xl border border-[#30374a] bg-[#1b2130] px-4 text-sm text-[#d1d6e0]"
                  >
                    <option>All skills</option>
                    {["Python", "React", "TypeScript", "AWS"].map(
                      (item) => (
                        <option key={item}>{item}</option>
                      ),
                    )}
                  </select>

                  <button
                    onClick={() => {
                      setSearch("");
                      setSkill("All skills");
                    }}
                    className="rounded-xl border border-[#30374a] px-4 text-xs text-[#adb6c6]"
                  >
                    Reset filters
                  </button>
                </div>

                {filtered.length ? (
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((user) => (
                      <ProfileCard
                        key={user.id}
                        user={user}
                        connected={following.includes(user.id)}
                        onConnect={connect}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[#42495c] py-16 text-center">
                    <Search
                      size={25}
                      className="mx-auto mb-3 text-[#aaa5ff]"
                    />
                    <h2 className="font-semibold text-white">
                      No developers found
                    </h2>
                    <p className="mt-2 text-sm text-[#969fb1]">
                      Try another name or skill.
                    </p>
                  </div>
                )}

                <p className="mt-5 text-center text-[10px] text-[#768196]">
                  Sample profiles · No backend connection configured
                </p>
              </>
            )}

            {screen === "feed" && (
              <div className="mx-auto max-w-[720px]">
                <Title
                  label="The developer community"
                  title="Community feed"
                  text="Ideas, projects, and conversations from your network."
                />

                <div className="space-y-4">
                  <Composer
                    title={composerTitle}
                    setTitle={setComposerTitle}
                    composer={composer}
                    setComposer={setComposer}
                    publish={publish}
                    publishing={publishing}
                    authenticated={!!sessionUser}
                    avatar={myProfile?.avatar}
                    avatarName={profileName || me.name}
                  />

                  {feedLoading && (
                    <p className="py-5 text-center text-sm text-[#929bad]">
                      Loading community posts...
                    </p>
                  )}
                  {feedError && (
                    <p role="alert" className="py-4 text-sm text-red-400">
                      {feedError}
                    </p>
                  )}
                  {!feedLoading && !feedError && posts.length === 0 && (
                    <p className="rounded-xl border border-dashed border-[#42495c] py-7 text-center text-sm text-[#929bad]">
                      No published posts yet. Be the first to share something.
                    </p>
                  )}

                  {posts.map((post) => (
                    <PostCard
                      key={post.id}
                      post={post}
                      onLike={like}
                      liking={likingPostIds.includes(post.id)}
                    />
                  ))}
                </div>

                <p className="mt-5 text-center text-[10px] text-[#778196]">
                  Posts are loaded from the DevConnect backend.
                </p>
              </div>
            )}

            {screen === "profile" && (
              <>
                <Title
                  label="Your professional identity"
                  title="My profile"
                  text="Show the community what you’re building and what you care about."
                />

                <div className="overflow-hidden rounded-2xl border border-[#2c3345] bg-[#191f2d]">
                  <div className="h-32 border-b border-[#34374d] bg-[#24243a]" />

                  <div className="p-5 sm:p-8">
                    <div className="flex items-center justify-between">

                      {myProfile?.avatar ? (
                        <img
                          src={myProfile.avatar}
                          alt={profileName || "Your profile"}
                          className="h-16 w-16 shrink-0 rounded-full object-cover ring-2 ring-[#252b3c]"
                        />
                      ) : (
                        <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full bg-[#706BFF] text-lg font-bold text-white ring-2 ring-[#252b3c]">
                          {profileName
                            .trim()
                            .split(/\s+/)
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((part) => part[0].toUpperCase())
                            .join("") || "?"}
                        </div>
                      )}

                      <button
                        onClick={() => setEdit(!edit)}
                        className="rounded-lg border border-[#3c4559] px-4 py-2 text-xs font-semibold"
                      >
                        {edit ? "Cancel" : "Edit profile"}
                      </button>
                    </div>

                    {edit ? (
                      <div className="mt-6 max-w-xl space-y-4">
                        <div className="space-y-3">
                          <label className="block text-xs font-medium text-[#c0c7d5]">
                            Profile picture

                            <input
                              type="file"
                              accept="image/*"
                              onChange={(event) => {
                                const file = event.target.files?.[0];

                                if (!file) return;

                                const maxSize = 5 * 1024 * 1024;
                                const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

                                if (!allowedTypes.includes(file.type)) {
                                  setNotice("Only JPEG, PNG, and WebP images are accepted.");
                                  event.target.value = "";
                                  return;
                                }

                                if (file.size > maxSize) {
                                  setNotice("Profile picture must not exceed 5 MB.");
                                  event.target.value = "";
                                  return;
                                }

                                setAvatarFile(file);
                                setAvatarPreview(URL.createObjectURL(file));
                                setAvatarRemovalRequested(false);
                                setNotice("");
                              }}
                              className="mt-2 block w-full text-xs text-[#aab3c3] file:mr-3 file:rounded-lg file:border-0 file:bg-[#706BFF] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white"
                            />
                          </label>

                          {!avatarRemovalRequested && (avatarPreview || myProfile?.avatar) && (
                            <div className="flex items-center gap-3">
                              <img
                                src={avatarPreview || myProfile?.avatar || ""}
                                alt="Profile picture preview"
                                className="h-20 w-20 rounded-full object-cover ring-2 ring-[#343c50]"
                              />

                              <button
                                type="button"
                                onClick={() => {
                                  setAvatarFile(null);
                                  setAvatarPreview("");
                                  setAvatarRemovalRequested(true);
                                  setNotice("");
                                }}
                                className="rounded-lg border border-red-500/40 px-3 py-2 text-xs font-medium text-red-400 transition hover:bg-red-500/10"
                              >
                                Remove picture
                              </button>
                            </div>
                          )}
                        </div>
                        <Field
                          label="Name"
                          value={profileName}
                          onChange={setProfileName}
                        />

                        <label className="block text-xs font-medium text-[#c0c7d5]">
                          Biography
                          <textarea
                            value={profileBio}
                            onChange={(event) =>
                              setProfileBio(event.target.value)
                            }
                            maxLength={300}
                            rows={4}
                            className="mt-2 block w-full rounded-lg border border-[#343c50] bg-[#111520] p-3 text-sm text-white outline-none focus:border-[#706BFF]"
                          />
                        </label>

                        <Field
                          label="Skills (comma separated)"
                          value={profileSkills}
                          onChange={setProfileSkills}
                        />

                        <button
                          disabled={profileSaving || !myProfile}
                          onClick={async () => {
                            if (!profileName.trim() || !myProfile) {
                              setNotice("Please enter your name before saving.");
                              return;
                            }

                            const nameParts = profileName.trim().split(/\s+/);
                            const firstName = nameParts.shift() || "";
                            const lastName = nameParts.join(" ");

                            const skills = profileSkills
                              .split(",")
                              .map((skill) => skill.trim())
                              .filter(Boolean);

                            setProfileSaving(true);
                            setNotice("");

                            try {
                              if (avatarFile) {
                                await api.updateMyAvatar(myProfile.id, avatarFile);
                              }

                              await api.updateMyProfile(myProfile.id, {
                                first_name: firstName,
                                last_name: lastName,
                                bio: profileBio,
                                ...(avatarRemovalRequested ? { avatar: null } : {}),
                                profile: {
                                  skills,
                                },
                              });

                              const updatedProfile = await api.getMyProfile();

                              setMyProfile(updatedProfile);
                              setAvatarFile(null);
                              setAvatarPreview("");
                              setProfileName(
                                [updatedProfile.first_name, updatedProfile.last_name]
                                  .filter(Boolean)
                                  .join(" "),
                              );
                              setProfileBio(updatedProfile.bio || "");
                              setProfileSkills(updatedProfile.profile?.skills?.join(", ") || "");

                              setEdit(false);
                              setNotice("Profile saved successfully.");

                              window.setTimeout(() => setNotice(""), 3500);
                            } catch (error) {
                              setNotice(
                                error instanceof Error
                                  ? `Profile could not be saved: ${error.message}`
                                  : "Profile could not be saved. Please try again.",
                              );
                            } finally {
                              setProfileSaving(false);
                            }
                          }}
                          className="rounded-lg bg-[#706BFF] px-4 py-2.5 text-xs font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {profileSaving ? "Saving..." : "Save changes"}
                        </button>

                        <p className="text-[10px] text-[#8590a4]">
                          Profile edits are temporary and are not sent to
                          Django or saved.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-5 grid gap-8 md:grid-cols-[1fr_220px]">
                        <div>
                          {profileLoading ? (
                            <p className="text-sm text-[#aab3c3]">
                              Loading your profile...
                            </p>
                          ) : profileError ? (
                            <p className="text-sm text-red-400">
                              {profileError}
                            </p>
                          ) : (
                            <>
                              <h2 className="text-2xl font-bold text-white">
                                {profileName || "Your name"}
                              </h2>

                              <p className="mt-1 text-sm text-[#aab3c3]">
                                {myProfile?.profile?.job_title ||
                                  "Professional headline not added"}
                                {myProfile?.profile?.company
                                  ? ` · ${myProfile.profile.company}`
                                  : ""}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-[#8c96a9]">
                                {myProfile?.location && (
                                  <span>{myProfile.location}</span>
                                )}

                                {myProfile?.github_username && (
                                  <a
                                    href={`https://github.com/${myProfile.github_username}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#aaa5ff]"
                                  >
                                    <Github
                                      size={12}
                                      className="mr-1 inline"
                                    />
                                    GitHub
                                  </a>
                                )}

                                {myProfile?.website && (
                                  <a
                                    href={myProfile.website}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-[#aaa5ff]"
                                  >
                                    Website
                                  </a>
                                )}
                              </div>

                              <p className="mt-5 text-sm leading-7 text-[#c5ccda]">
                                {profileBio || "No biography added yet."}
                              </p>

                              <h3 className="mb-3 mt-7 text-sm font-semibold text-white">
                                Skills & tools
                              </h3>

                              <div className="flex flex-wrap gap-2">
                                {profileSkills
                                  .split(",")
                                  .map((item) => item.trim())
                                  .filter(Boolean)
                                  .map((item) => (
                                    <span
                                      key={item}
                                      className="rounded-lg border border-[#343c50] bg-[#22293a] px-3 py-1.5 text-xs"
                                    >
                                      {item}
                                    </span>
                                  ))}

                                {!profileSkills.trim() && (
                                  <p className="text-xs text-[#8c96a9]">
                                    No skills added yet.
                                  </p>
                                )}
                              </div>

                              <h3 className="mb-3 mt-7 text-sm font-semibold text-white">
                                Experience
                              </h3>

                              {myProfile?.profile?.experience_years != null ? (
                                <p className="text-sm text-[#c5ccda]">
                                  {myProfile.profile.experience_years} years of
                                  experience
                                </p>
                              ) : (
                                <p className="text-xs text-[#8c96a9]">
                                  No experience details added yet.
                                </p>
                              )}

                              <h3 className="mb-3 mt-7 text-sm font-semibold text-white">
                                Social links
                              </h3>

                              <div className="flex flex-wrap gap-3">
                                {myProfile?.github_username && (
                                  <a
                                    href={`https://github.com/${myProfile.github_username}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-[#aaa5ff]"
                                  >
                                    GitHub{" "}
                                    <ArrowRight
                                      size={12}
                                      className="ml-1 inline"
                                    />
                                  </a>
                                )}

                                {myProfile?.twitter_handle && (
                                  <a
                                    href={`https://twitter.com/${myProfile.twitter_handle.replace(
                                      /^@/,
                                      "",
                                    )}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-[#aaa5ff]"
                                  >
                                    X / Twitter{" "}
                                    <ArrowRight
                                      size={12}
                                      className="ml-1 inline"
                                    />
                                  </a>
                                )}

                                {myProfile?.profile?.linkedin_url && (
                                  <a
                                    href={myProfile.profile.linkedin_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-[#aaa5ff]"
                                  >
                                    LinkedIn{" "}
                                    <ArrowRight
                                      size={12}
                                      className="ml-1 inline"
                                    />
                                  </a>
                                )}

                                {myProfile?.profile?.portfolio_url && (
                                  <a
                                    href={myProfile.profile.portfolio_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="text-xs text-[#aaa5ff]"
                                  >
                                    Portfolio{" "}
                                    <ArrowRight
                                      size={12}
                                      className="ml-1 inline"
                                    />
                                  </a>
                                )}

                                {!myProfile?.github_username &&
                                  !myProfile?.twitter_handle &&
                                  !myProfile?.profile?.linkedin_url &&
                                  !myProfile?.profile?.portfolio_url && (
                                    <p className="text-xs text-[#8c96a9]">
                                      No social links added yet.
                                    </p>
                                  )}
                              </div>
                            </>
                          )}
                        </div>

                        <div className="rounded-xl border border-[#30374a] bg-[#202637] p-4">
                          <span className="text-xs text-[#929caf]">
                            Profile information
                          </span>
                          <p className="mt-2 text-sm font-semibold text-white">
                            {myProfile?.username || "—"}
                          </p>
                          <p className="mt-2 text-xs text-[#8b95a8]">
                            Your profile information is loaded from Django.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}

            {screen === "notifications" && (
              <>
                <Title
                  label="Stay in the loop"
                  title="Notifications"
                  text="Recent activity from your developer network."
                />

                <div className="mb-4 flex justify-end">
                  <button
                    onClick={() => setReadAll(true)}
                    className="text-xs font-semibold text-[#aaa5ff]"
                  >
                    Mark all as read
                  </button>
                </div>

                <div className="overflow-hidden rounded-2xl border border-[#2b3244] bg-[#191f2d]">
                  {mockNotifications.map((notification) => (
                    <div
                      key={notification.name}
                      className={cx(
                        "flex items-center gap-4 border-b border-[#2b3244] px-5 py-5 last:border-0",
                        notification.unread &&
                          !readAll &&
                          "bg-[#706BFF]/[.07]",
                      )}
                    >
                      <img
                        src={notification.avatar}
                        alt=""
                        className="h-11 w-11 rounded-full object-cover"
                      />

                      <div className="flex-1 text-sm text-[#cbd1dd]">
                        <b className="text-white">
                          {notification.name}
                        </b>{" "}
                        {notification.action}
                        <p className="mt-1 text-[10px] text-[#7f899d]">
                          {notification.time}
                        </p>
                      </div>

                      {notification.unread && !readAll && (
                        <span className="h-2 w-2 rounded-full bg-[#aaa5ff]" />
                      )}
                    </div>
                  ))}
                </div>

                <p className="mt-4 text-center text-[10px] text-[#788297]">
                  Example notifications · Mock data
                </p>
              </>
            )}
          </main>

          <aside className="hidden w-[250px] shrink-0 pt-9 xl:block">
            <div className="rounded-2xl border border-[#2c3345] bg-[#191f2d] p-5">
              <h2 className="text-sm font-semibold text-white">
                People you may know
              </h2>

              <div className="mt-5 space-y-4">
                {developers.slice(0, 3).map((developer) => (
                  <div
                    key={developer.id}
                    className="flex items-center gap-3"
                  >
                    <Avatar user={developer} size="sm" />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-white">
                        {developer.name}
                      </p>
                      <p className="truncate text-[10px] text-[#8791a5]">
                        {developer.role.split(" · ")[0]}
                      </p>
                    </div>

                    <button
                      onClick={() => connect(developer.id)}
                      aria-label={`Connect with ${developer.name}`}
                      className="text-[#aaa5ff]"
                    >
                      {following.includes(developer.id) ? "✓" : "+"}
                    </button>
                  </div>
                ))}
              </div>

              <button
                onClick={() => go("discover")}
                className="mt-5 border-t border-[#2b3244] pt-4 text-xs font-semibold text-[#aaa5ff]"
              >
                Explore developers →
              </button>
            </div>

            <p className="px-2 pt-5 text-[10px] leading-5 text-[#687388]">
              DevConnect prototype
              <br />
              All profile and feed data is sample content.
            </p>
          </aside>
        </div>
      )}

      {screen !== "landing" && screen !== "auth" && (
        <div className="fixed inset-x-0 bottom-0 z-20 flex justify-around border-t border-[#292f40] bg-[#151a26]/95 px-2 py-2 backdrop-blur-xl md:hidden">
          {nav.map((item) => (
            <button
              key={item.id}
              onClick={() => go(item.id)}
              className={cx(
                "flex flex-col items-center gap-1 rounded-lg px-2 py-1 text-[10px]",
                screen === item.id
                  ? "text-[#b4b0ff]"
                  : "text-[#828da2]",
              )}
            >
              <item.icon size={19} />
              {item.label}
            </button>
          ))}
        </div>
      )}

      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl border border-[#414a60] bg-[#20283a] px-5 py-3 text-center text-xs text-white shadow-xl"
        >
          {notice}
        </div>
      )}
    </div>
  );
}


function Composer({
  title,
  setTitle,
  composer,
  setComposer,
  publish,
  publishing,
  authenticated,
  avatar,
  avatarName,
}: {
  title: string;
  setTitle: (value: string) => void;
  composer: string;
  setComposer: (value: string) => void;
  publish: (event: React.FormEvent<HTMLFormElement>) => void;
  publishing: boolean;
  authenticated: boolean;
  avatar?: string | null;
  avatarName: string;
}) {
  const composerUser = {
    ...me,
    name: avatarName,
    avatar: avatar || "",
  };

  return (
    <form
      onSubmit={publish}
      className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-4"
    >
      <div className="flex gap-3">
        <Avatar user={composerUser} />
        <div className="min-w-0 flex-1 space-y-3">
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            required
            maxLength={200}
            disabled={!authenticated || publishing}
            placeholder="Give your post a title..."
            className="w-full border-b border-[#343c50] bg-transparent py-2 text-sm font-semibold text-white outline-none placeholder:text-[#778197] focus:border-[#706BFF] disabled:opacity-50"
          />
          <textarea
            value={composer}
            onChange={(event) => setComposer(event.target.value)}
            rows={3}
            maxLength={500}
            required
            disabled={!authenticated || publishing}
            placeholder="Share something you’re building…"
            className="min-h-20 w-full resize-none bg-transparent py-2 text-sm text-white outline-none placeholder:text-[#778197] disabled:opacity-50"
          />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-[#2b3244] pt-3">
        <span className="text-[10px] text-[#7f899d]">
          {authenticated
            ? `${title.length}/200 title · ${composer.length}/500 content`
            : "Sign in to publish a post"}
        </span>

        <button
          type="submit"
          disabled={
            !authenticated ||
            publishing ||
            !title.trim() ||
            !composer.trim()
          }
          className="rounded-lg bg-[#706BFF] px-4 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {publishing ? "Publishing..." : "Publish post"}
        </button>
      </div>
    </form>
  );
}


function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-xs font-medium text-[#c0c7d5]">
      {label}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={100}
        className="mt-2 block h-11 w-full rounded-lg border border-[#343c50] bg-[#111520] px-3 text-sm text-white outline-none focus:border-[#706BFF]"
      />
    </label>
  );
}
