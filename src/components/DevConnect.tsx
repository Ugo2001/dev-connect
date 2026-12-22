
import Snippets from "@/components/Snippets";
import Messaging from "@/components/Messaging";
import { Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  Bookmark,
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
  me,
  type Developer,
  type Post,
} from "@/data/mockData";
import {
  api,
  ApiError,
  type BackendNotification,
  type BackendComment,
  type BackendPost,
  type SessionUser,
  type UserProfile,
} from "@/services/api";

type Screen =
  | "landing"
  | "home"
  | "search"
  | "discover"
  | "feed"
  | "profile"
  | "public-profile"
  | "snippets"
  | "notifications"
  | "messages"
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
  bookmarked: boolean;
  bookmarks: number;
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
    bookmarked: post.is_bookmarked,
    bookmarks: post.bookmarks_count,
  };
}

function mapBackendDeveloper(user: UserProfile): Developer {
  const fullName = `${user.first_name} ${user.last_name}`.trim();

  const roleParts = [
    user.profile?.job_title,
    user.profile?.company,
  ].filter(Boolean);

  return {
    id: user.id,
    name: fullName || user.username,
    username: user.username,
    role: roleParts.length ? roleParts.join(" at ") : "Developer",
    location: user.location || "",
    bio: user.bio || "",
    skills: user.profile?.skills || [],
    avatar: user.avatar || "",
  };
}

const cx = (...values: (string | false | undefined)[]) =>
  values.filter(Boolean).join(" ");

const nav = [
  { id: "home" as const, label: "Overview", icon: Compass },
  { id: "search" as const, label: "Search", icon: Search },
  { id: "discover" as const, label: "Discover", icon: Search },
  { id: "feed" as const, label: "Community", icon: Users },
  { id: "snippets" as const, label: "Snippets", icon: Code2 },
  { id: "notifications" as const, label: "Notifications", icon: Bell },
  { id: "messages" as const, label: "Messages", icon: MessageCircle },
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
  onBookmark,
  onToggleComments,
  onSubmitComment,
  onDeleteComment,
  onLikeComment,
  currentUserId,
  likingCommentIds,
  commentDraft,
  onCommentDraftChange,
  comments,
  commentsExpanded,
  commentsLoading,
  commentSubmitting,
  commentError,
  liking = false,
  bookmarking = false,
}: {
  post: FeedPost;
  onLike: (id: number) => void;
  onBookmark: (id: number) => void;
  onToggleComments: (id: number) => void;
  onSubmitComment: (id: number) => void;
  onDeleteComment: (id: number) => void;
  currentUserId: number | null;
  onLikeComment: (commentId: number) => void;
  likingCommentIds: number[];
  commentDraft: string;
  onCommentDraftChange: (id: number, value: string) => void;
  comments: BackendComment[];
  commentsExpanded: boolean;
  commentsLoading: boolean;
  commentSubmitting: boolean;
  commentError: string;
  liking?: boolean;
  bookmarking?: boolean;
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

      <div className="mt-5 flex items-center border-t border-[#2b3244] pt-4">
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

        <button
          onClick={() => onToggleComments(post.id)}
          className="ml-6 flex items-center gap-2 text-xs text-[#929bad] hover:text-[#aaa5ff]"
        >
          <MessageCircle size={16} />
          {post.comments} comments
        </button>

        <button
          onClick={() => onBookmark(post.id)}
          disabled={bookmarking}
          className={cx(
            "ml-auto flex items-center gap-2 text-xs",
            "disabled:cursor-not-allowed disabled:opacity-50",
            post.bookmarked
              ? "text-[#aaa5ff]"
              : "text-[#929bad] hover:text-[#aaa5ff]",
          )}
        >
          <Bookmark
            size={16}
            fill={post.bookmarked ? "currentColor" : "none"}
          />
          {post.bookmarks} bookmarks
        </button>
      </div>

      {commentsExpanded && (
        <div className="mt-5 border-t border-[#2b3244] pt-5">
          <h4 className="mb-4 text-sm font-semibold text-white">
            Comments
          </h4>

          {commentsLoading ? (
            <p className="text-xs text-[#929bad]">
              Loading comments...
            </p>
          ) : comments.length === 0 ? (
            <p className="text-xs text-[#929bad]">
              No comments yet. Be the first to comment.
            </p>
          ) : (
            <div className="space-y-4">
              {comments.map((comment) => (
                <div key={comment.id} className="flex gap-3">
                  <div className="min-w-0 flex-1 rounded-xl bg-[#222a3a] p-3">
                    <div className="mb-2 text-xs font-semibold text-white">
                      {comment.author.username}
                    </div>

                    <p className="whitespace-pre-wrap text-sm leading-6 text-[#d1d6e1]">
                      {comment.content}
                    </p>

                    <div className="mt-3 flex items-center justify-between">
                      <span className="text-[10px] text-[#858fa3]">
                        {new Date(comment.created_at).toLocaleString()}
                      </span>

                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onLikeComment(comment.id)}
                          disabled={likingCommentIds.includes(comment.id)}
                          aria-label={comment.is_liked ? "Unlike comment" : "Like comment"}
                          title={comment.is_liked ? "Unlike comment" : "Like comment"}
                          className={`cursor-pointer transition-colors ${
                            comment.is_liked
                              ? "text-rose-500 hover:text-rose-400"
                              : "text-[#aab4c5] hover:text-rose-400"
                          } disabled:cursor-wait disabled:opacity-70`}
                        >
                          <Heart
                            size={16}
                            fill={comment.is_liked ? "currentColor" : "none"}
                          />
                        </button>

                        <span className="text-xs text-[#858fa3]">
                          {comment.likes_count}
                        </span>

                        {currentUserId === comment.author.id && (
                          <button
                            type="button"
                            onClick={() => onDeleteComment(comment.id)}
                            aria-label="Delete comment"
                            title="Delete comment"
                            className="text-rose-400 transition-colors hover:text-rose-300"
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {commentError && (
            <p className="mt-3 text-xs text-rose-400">
              {commentError}
            </p>
          )}

          <div className="mt-4">
            <textarea
              value={commentDraft}
              onChange={(event) =>
                onCommentDraftChange(post.id, event.target.value)
              }
              placeholder="Write a comment..."
              rows={3}
              className="w-full resize-none rounded-xl border border-[#343d51] bg-[#222a3a] p-3 text-sm text-white outline-none placeholder:text-[#778196] focus:border-[#aaa5ff]"
            />

            <button
              onClick={() => onSubmitComment(post.id)}
              disabled={commentSubmitting || !commentDraft.trim()}
              className="mt-3 rounded-lg bg-[#aaa5ff] px-4 py-2 text-xs font-semibold text-[#191f2d] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {commentSubmitting ? "Posting..." : "Post comment"}
            </button>
          </div>
        </div>
      )}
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
    const requestedScreen = window.location.hash.slice(1).split("/")[0];

    const validScreens: Screen[] = [
      "landing",
      "home",
      "search",
      "discover",
      "feed",
      "profile",
      "public-profile",
      "snippets",
      "notifications",
      "messages",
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
  const [bookmarkingPostIds, setBookmarkingPostIds] = useState<number[]>([]);
  const [commentsByPost, setCommentsByPost] = useState<
    Record<number, BackendComment[]>
  >({});
  const [loadingCommentsFor, setLoadingCommentsFor] = useState<number[]>([]);
  const [submittingCommentFor, setSubmittingCommentFor] = useState<number[]>([]);
  const [commentDrafts, setCommentDrafts] = useState<Record<number, string>>({});
  const [commentErrors, setCommentErrors] = useState<Record<number, string>>({});
  const [likingCommentIds, setLikingCommentIds] = useState<number[]>([]);
  const [expandedCommentsFor, setExpandedCommentsFor] = useState<number[]>([]);
  const [following, setFollowing] = useState<number[]>([]);
  const [databaseDevelopers, setDatabaseDevelopers] = useState<Developer[]>([]);
  const [developersLoading, setDevelopersLoading] = useState(true);
  const [developersError, setDevelopersError] = useState("");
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
  const [viewedProfile, setViewedProfile] = useState<UserProfile | null>(null);
  const [viewedProfileLoading, setViewedProfileLoading] = useState(false);
  const [viewedProfileError, setViewedProfileError] = useState("");
  const [viewedProfileId, setViewedProfileId] = useState<number | null>(() => {
    const match = window.location.hash.match(/^#public-profile\/(\d+)$/);
    return match ? Number(match[1]) : null;
  });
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
  const [notifications, setNotifications] = useState<BackendNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(false);
  const [notificationsError, setNotificationsError] = useState("");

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
          const requestedScreen = window.location.hash.slice(1).split("/")[0] as Screen;

          const protectedScreens: Screen[] = [
            "home",
            "search",
            "discover",
            "feed",
            "profile",
            "public-profile",
            "notifications",
            "messages",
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
      const currentHash = window.location.hash.slice(1);
      const requestedScreen = currentHash.split("/")[0];

      const profileMatch = currentHash.match(/^public-profile\/(\d+)$/);
      const profileId = profileMatch ? Number(profileMatch[1]) : null;

      setViewedProfileId(profileId);

      const validScreens: Screen[] = [
        "landing",
        "home",
        "search",
        "discover",
        "feed",
        "profile",
        "public-profile",
        "snippets",
        "notifications",
        "messages",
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
      setFollowing([]);
      return;
    }

    let active = true;

    const loadMyProfile = async () => {
      setProfileLoading(true);
      setProfileError("");

      try {
        const profile = await api.getMyProfile();

        if (!active) return;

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

    const loadFollowing = async () => {
      try {
        const users = await api.getFollowing(sessionUser.id);

        if (!active) return;

        setFollowing(users.map((user) => user.id));
      } catch (error) {
        if (!active) return;

        setFollowing([]);
        console.error("Unable to load following list:", error);
      }
    };

    void loadMyProfile();
    void loadFollowing();

    return () => {
      active = false;
    };
  }, [sessionUser]);

  useEffect(() => {
    if (!sessionUser) {
      setNotifications([]);
      setUnreadCount(0);
      setNotificationsError("");
      setNotificationsLoading(false);
      return;
    }

    let active = true;
    let isFirstLoad = true;

    const loadNotifications = async () => {
      if (isFirstLoad && active) {
        setNotificationsLoading(true);
      }

      try {
        const [allResponse, unreadResponse] = await Promise.all([
          api.getNotifications(),
          api.getUnreadNotifications(),
        ]);

        if (!active) return;

        setNotifications(allResponse.results);
        setUnreadCount(unreadResponse.count);
        setNotificationsError("");
      } catch (error) {
        if (!active) return;

        setNotificationsError(
          error instanceof Error
            ? error.message
            : "Unable to load notifications.",
        );

        console.error("Unable to load notifications:", error);
      } finally {
        if (active && isFirstLoad) {
          setNotificationsLoading(false);
          isFirstLoad = false;
        }
      }
    };

    void loadNotifications();

    const pollingInterval = window.setInterval(() => {
      void loadNotifications();
    }, 30000);

    return () => {
      active = false;
      window.clearInterval(pollingInterval);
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

  useEffect(() => {
    let active = true;

    const loadDevelopers = async () => {
      setDevelopersLoading(true);
      setDevelopersError("");

      try {
        const response = await api.getUsers();

        if (active) {
          setDatabaseDevelopers(
            response.results.map(mapBackendDeveloper),
          );
        }
      } catch (error) {
        if (active) {
          setDevelopersError(
            error instanceof Error
              ? error.message
              : "Unable to load developers.",
          );
        }
      } finally {
        if (active) {
          setDevelopersLoading(false);
        }
      }
    };

    void loadDevelopers();

    return () => {
      active = false;
    };
  }, []);

  const availableSkills = useMemo(
    () =>
      Array.from(
        new Set(databaseDevelopers.flatMap((developer) => developer.skills)),
      ).sort((a, b) => a.localeCompare(b)),
    [databaseDevelopers],
  );

  const filtered = useMemo(
    () =>
      databaseDevelopers.filter(
        (developer) =>
          developer.id !== sessionUser?.id &&
          `${developer.name} ${developer.role} ${developer.location} ${developer.skills.join(" ")}`
            .toLowerCase()
            .includes(search.toLowerCase()) &&
          (skill === "All skills" ||
            developer.skills.some((item) =>
              item.toLowerCase().includes(skill.toLowerCase()),
            )),
      ),
    [databaseDevelopers, sessionUser, search, skill],
  );

  const searchResults = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return {
        developers: [],
        posts: [],
      };
    }

    const developers = databaseDevelopers.filter((developer) => {
      const searchableText = [
        developer.name,
        developer.username || "",
        developer.role,
        developer.location,
        developer.bio,
        ...developer.skills,
      ]
        .join(" ")
        .toLowerCase();

      return (
        developer.id !== sessionUser?.id &&
        searchableText.includes(query)
      );
    });

    const matchingPosts = posts.filter((post) => {
      const searchableText = [
        post.title,
        post.content,
        ...post.tags,
        post.author.name,
        post.author.username || "",
      ]
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });

    return {
      developers,
      posts: matchingPosts,
    };
  }, [search, databaseDevelopers, posts, sessionUser]);

  const go = (next: Screen) => {
    window.history.pushState(null, "", `#${next}`);
    setScreen(next);
    setMenuOpen(false);
  };

  const openDeveloperProfile = (userId: number) => {
    setViewedProfileId(userId);
    setViewedProfile(null);
    setViewedProfileError("");
    setViewedProfileLoading(true);

    window.history.pushState(null, "", `#public-profile/${userId}`);
    setScreen("public-profile");
    setMenuOpen(false);
  };

  useEffect(() => {
    if (screen !== "public-profile" || viewedProfileId === null) {
      return;
    }

    let active = true;

    const loadViewedProfile = async () => {
      setViewedProfileLoading(true);
      setViewedProfileError("");
      setViewedProfile(null);

      try {
        const profile = await api.getUserProfile(viewedProfileId);

        if (active) {
          setViewedProfile(profile);
        }
      } catch (error) {
        if (active) {
          setViewedProfileError(
            error instanceof Error
              ? error.message
              : "Unable to load this developer's profile.",
          );
        }
      } finally {
        if (active) {
          setViewedProfileLoading(false);
        }
      }
    };

    void loadViewedProfile();

    return () => {
      active = false;
    };
  }, [screen, viewedProfileId]);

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

  const bookmark = async (id: number) => {
    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to bookmark community posts.");
      return;
    }

    if (bookmarkingPostIds.includes(id)) return;

    const target = posts.find((post) => post.id === id);
    if (!target) return;

    setBookmarkingPostIds((current) => [...current, id]);

    try {
      const response = target.bookmarked
        ? await api.unbookmarkPost(id)
        : await api.bookmarkPost(id);

      setPosts((current) =>
        current.map((post) =>
          post.id === id
            ? {
                ...post,
                bookmarked: !target.bookmarked,
                bookmarks:
                  response.bookmarks_count ?? post.bookmarks,
              }
            : post,
        ),
      );
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Unable to update bookmark: ${error.message}`
          : "Unable to update bookmark.",
      );

      window.setTimeout(() => setNotice(""), 3500);
    } finally {
      setBookmarkingPostIds((current) =>
        current.filter((postId) => postId !== id),
      );
    }
  };

  const loadComments = async (postId: number) => {
    if (loadingCommentsFor.includes(postId)) return;

    setLoadingCommentsFor((current) => [...current, postId]);
    setCommentErrors((current) => ({
      ...current,
      [postId]: "",
    }));

    try {
      const comments = await api.getComments(postId);

      setCommentsByPost((current) => ({
        ...current,
        [postId]: comments,
      }));
    } catch (error) {
      setCommentErrors((current) => ({
        ...current,
        [postId]:
          error instanceof Error
            ? error.message
            : "Unable to load comments.",
      }));
    } finally {
      setLoadingCommentsFor((current) =>
        current.filter((id) => id !== postId),
      );
    }
  };

  const toggleComments = async (postId: number) => {
    const isExpanded = expandedCommentsFor.includes(postId);

    if (isExpanded) {
      setExpandedCommentsFor((current) =>
        current.filter((id) => id !== postId),
      );
      return;
    }

    setExpandedCommentsFor((current) => [...current, postId]);

    if (!commentsByPost[postId]) {
      await loadComments(postId);
    }
  };

  const submitComment = async (postId: number) => {
    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to comment on community posts.");
      return;
    }

    const content = (commentDrafts[postId] || "").trim();

    if (!content) {
      setCommentErrors((current) => ({
        ...current,
        [postId]: "Write a comment before submitting.",
      }));
      return;
    }

    if (submittingCommentFor.includes(postId)) return;

    setSubmittingCommentFor((current) => [...current, postId]);
    setCommentErrors((current) => ({
      ...current,
      [postId]: "",
    }));

    try {
      const newComment = await api.createComment({
        post: postId,
        content,
      });

      setCommentsByPost((current) => ({
        ...current,
        [postId]: [...(current[postId] || []), newComment],
      }));

      setPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? { ...post, comments: post.comments + 1 }
            : post,
        ),
      );

      setCommentDrafts((current) => ({
        ...current,
        [postId]: "",
      }));
    } catch (error) {
      setCommentErrors((current) => ({
        ...current,
        [postId]:
          error instanceof Error
            ? error.message
            : "Unable to submit comment.",
      }));
    } finally {
      setSubmittingCommentFor((current) =>
        current.filter((id) => id !== postId),
      );
    }
  };

  const deleteComment = async (postId: number, commentId: number) => {
    try {
      await api.deleteComment(commentId);

      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).filter(
          (comment) => comment.id !== commentId,
        ),
      }));

      setPosts((current) =>
        current.map((post) =>
          post.id === postId
            ? { ...post, comments: Math.max(0, post.comments - 1) }
            : post,
        ),
      );
    } catch (error) {
      setCommentErrors((current) => ({
        ...current,
        [postId]:
          error instanceof Error
            ? error.message
            : "Unable to delete comment.",
      }));
    }
  };

  const likeComment = async (postId: number, commentId: number) => {
    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to react to comments.");
      return;
    }

    if (likingCommentIds.includes(commentId)) return;

    const comment = (commentsByPost[postId] || []).find(
      (item) => item.id === commentId
    );

    if (!comment) return;

    setLikingCommentIds((current) => [...current, commentId]);
    setCommentErrors((current) => ({ ...current, [postId]: "" }));

    try {
      const response = comment.is_liked
        ? await api.unlikeComment(commentId)
        : await api.likeComment(commentId);

      setCommentsByPost((current) => ({
        ...current,
        [postId]: (current[postId] || []).map((item) =>
          item.id === commentId
            ? {
                ...item,
                likes_count: response.likes_count,
                is_liked: !comment.is_liked,
              }
            : item
        ),
      }));
    } catch (error) {
      setCommentErrors((current) => ({
        ...current,
        [postId]:
          error instanceof Error
            ? error.message
            : "Unable to update comment reaction.",
      }));
    } finally {
      setLikingCommentIds((current) =>
        current.filter((id) => id !== commentId)
      );
    }
  };

  const connectingUserIds = useRef<number[]>([]);

  const connect = async (id: number) => {
    if (!sessionUser) {
      openAuth("login");
      setNotice("Sign in to follow community members.");
      return;
    }

    if (connectingUserIds.current.includes(id)) return;

    const isFollowing = following.includes(id);

    connectingUserIds.current = [...connectingUserIds.current, id];

    try {
      if (isFollowing) {
        await api.unfollowUser(id);

        setFollowing((current) =>
          current.filter((userId) => userId !== id),
        );
      } else {
        await api.followUser(id);

        setFollowing((current) =>
          current.includes(id) ? current : [...current, id],
        );
      }
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Unable to update follow status: ${error.message}`
          : "Unable to update follow status.",
      );

      window.setTimeout(() => setNotice(""), 3500);
    } finally {
      connectingUserIds.current =
        connectingUserIds.current.filter((userId) => userId !== id);
    }
  };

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

  const markNotificationRead = async (id: number) => {
    try {
      await api.markNotificationRead(id);

      setNotifications((current) =>
        current.map((notification) =>
          notification.id === id
            ? { ...notification, is_read: true }
            : notification,
        ),
      );

      setUnreadCount((current) => Math.max(0, current - 1));
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Unable to mark notification as read: ${error.message}`
          : "Unable to mark notification as read.",
      );

      window.setTimeout(() => setNotice(""), 3500);
    }
  };

  const markAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead();

      setNotifications((current) =>
        current.map((notification) => ({
          ...notification,
          is_read: true,
        })),
      );

      setUnreadCount(0);
      setNotice("All notifications marked as read.");

      window.setTimeout(() => setNotice(""), 3500);
    } catch (error) {
      setNotice(
        error instanceof Error
          ? `Unable to mark all notifications as read: ${error.message}`
          : "Unable to mark all notifications as read.",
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

          {item.id === "notifications" && unreadCount > 0 && (
            <span className="ml-auto rounded-full bg-[#ed7288] px-1.5 py-0.5 text-[9px] text-white">
              {unreadCount > 99 ? "99+" : unreadCount}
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
                placeholder="Search developers and posts"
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
                Connect with developers and explore the community.
              </p>
            </div>

            <div className="relative mt-14 grid gap-3 sm:grid-cols-3">
              {databaseDevelopers
                .filter((developer) => developer.id !== sessionUser?.id)
                .slice(0, 3).map((person, index) => (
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

            {authMode === "login" && (
              <>
                <div className="flex items-center gap-3 py-1">
                  <div className="h-px flex-1 bg-[#343c50]" />
                  <span className="text-[10px] uppercase tracking-wider text-[#7c879b]">
                    Or continue with
                  </span>
                  <div className="h-px flex-1 bg-[#343c50]" />
                </div>

                <button
                  type="button"
                  onClick={() => {
                    window.location.assign(
                      "http://127.0.0.1:8000/api/auth/login/github/",
                    );
                  }}
                  className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-[#343c50] bg-[#111520] text-sm font-semibold text-white transition-colors hover:bg-[#252d3e]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                    className="h-5 w-5 fill-current"
                  >
                    <path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.55.1.76-.24.76-.54v-2.1c-3.1.67-3.76-1.32-3.76-1.32-.5-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15 1 1.7 2.62 1.21 3.26.93.1-.72.39-1.21.71-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.05 1.15a10.6 10.6 0 0 1 5.56 0c2.11-1.45 3.05-1.15 3.05-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.62 5.24-5.11 5.52.4.35.76 1.03.76 2.08v3.06c0 .3.2.65.77.54A11.1 11.1 0 0 0 12 .9Z" />
                  </svg>
                  Continue with GitHub
                </button>
              </>
            )}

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
                        onBookmark={bookmark}
                        liking={likingPostIds.includes(post.id)}
                        onLikeComment={(commentId) => likeComment(post.id, commentId)}
                        likingCommentIds={likingCommentIds}
                        bookmarking={bookmarkingPostIds.includes(post.id)}
                        onToggleComments={toggleComments}
                        onSubmitComment={submitComment}
                        onDeleteComment={(commentId) =>
                          deleteComment(post.id, commentId)
                        }
                        currentUserId={sessionUser?.id ?? null}
                        commentDraft={commentDrafts[post.id] || ""}
                        onCommentDraftChange={(id, value) =>
                          setCommentDrafts((current) => ({
                            ...current,
                            [id]: value,
                          }))
                        }
                        comments={commentsByPost[post.id] || []}
                        commentsExpanded={expandedCommentsFor.includes(post.id)}
                        commentsLoading={loadingCommentsFor.includes(post.id)}
                        commentSubmitting={submittingCommentFor.includes(post.id)}
                        commentError={commentErrors[post.id] || ""}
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
                      {databaseDevelopers
                        .filter((developer) => developer.id !== sessionUser?.id)
                        .slice(0, 3).map((developer) => (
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



            {screen === "search" && (
              <>
                <Title
                  label="Explore DevConnect"
                  title="Search"
                  text="Find developers, explore their skills, and discover community posts."
                />

                <div className="mb-6">
                  <input
                    type="search"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        go("search");
                      }
                    }}
                    placeholder="Search developers and posts"
                    className="w-full rounded-xl border border-[#343c50] bg-[#191f2d] px-4 py-3 text-sm text-white outline-none focus:border-[#706BFF]"
                  />
                </div>

                {!search.trim() ? (
                  <p className="py-10 text-center text-sm text-[#929caf]">
                    Enter a name, skill, keyword, or topic to search.
                  </p>
                ) : (
                  <div className="space-y-8">
                    <section>
                      <h2 className="mb-4 text-lg font-semibold text-white">
                        Developers ({searchResults.developers.length})
                      </h2>

                      {developersLoading ? (
                        <p className="text-sm text-[#929caf]">
                          Loading developers...
                        </p>
                      ) : developersError ? (
                        <p className="text-sm text-red-400">
                          Unable to load developers: {developersError}
                        </p>
                      ) : searchResults.developers.length > 0 ? (
                        <div className="grid gap-4 md:grid-cols-2">
                          {searchResults.developers.map((developer) => (
                            <article
                              key={developer.id}
                              className="rounded-xl border border-[#2c3345] bg-[#191f2d] p-5"
                            >
                              <div className="flex items-center gap-3">
                                {developer.avatar ? (
                                  <img
                                    src={developer.avatar}
                                    alt={developer.name}
                                    className="h-12 w-12 rounded-full object-cover"
                                  />
                                ) : (
                                  <div className="grid h-12 w-12 place-items-center rounded-full bg-[#706BFF] font-bold text-white">
                                    {developer.name[0]?.toUpperCase() || "?"}
                                  </div>
                                )}

                                <div className="min-w-0">
                                  <h3 className="font-semibold text-white">
                                    {developer.name}
                                  </h3>
                                  {developer.username && (
                                    <p className="text-xs text-[#929caf]">
                                      @{developer.username}
                                    </p>
                                  )}
                                  <p className="text-xs text-[#aaa5ff]">
                                    {developer.role}
                                  </p>
                                </div>
                              </div>

                              <p className="mt-3 text-sm text-[#c0c7d5]">
                                {developer.bio || "No biography provided."}
                              </p>

                              <p className="mt-2 text-xs text-[#929caf]">
                                {developer.location || "Location not specified"}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">
                                {developer.skills.map((item) => (
                                  <span
                                    key={item}
                                    className="rounded-full bg-[#292e43] px-2.5 py-1 text-xs text-[#c7caff]"
                                  >
                                    {item}
                                  </span>
                                ))}
                              </div>

                              <button
                                onClick={() => openDeveloperProfile(developer.id)}
                                className="mt-4 rounded-lg border border-[#3c4559] px-4 py-2 text-xs font-semibold text-white hover:bg-[#292e43]"
                              >
                                View profile
                              </button>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#929caf]">
                          No matching developers found.
                        </p>
                      )}
                    </section>

                    <section>
                      <h2 className="mb-4 text-lg font-semibold text-white">
                        Community posts ({searchResults.posts.length})
                      </h2>

                      {feedLoading ? (
                        <p className="text-sm text-[#929caf]">
                          Loading community posts...
                        </p>
                      ) : feedError ? (
                        <p className="text-sm text-red-400">
                          Unable to load community posts: {feedError}
                        </p>
                      ) : searchResults.posts.length > 0 ? (
                        <div className="space-y-4">
                          {searchResults.posts.map((post) => (
                            <article
                              key={post.id}
                              className="rounded-xl border border-[#2c3345] bg-[#191f2d] p-5"
                            >
                              <h3 className="font-semibold text-white">
                                {post.title || "Community post"}
                              </h3>

                              <p className="mt-2 text-xs text-[#aaa5ff]">
                                By {post.author.name}
                                {post.author.username
                                  ? ` (@${post.author.username})`
                                  : ""}
                              </p>

                              <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#c0c7d5]">
                                {post.content}
                              </p>

                              <div className="mt-3 flex flex-wrap gap-2">
                                {post.tags.map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-full bg-[#292e43] px-2.5 py-1 text-xs text-[#c7caff]"
                                  >
                                    #{tag}
                                  </span>
                                ))}
                              </div>
                            </article>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm text-[#929caf]">
                          No matching community posts found.
                        </p>
                      )}
                    </section>
                  </div>
                )}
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
                    {availableSkills.map((item) => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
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

                {developersLoading ? (
                  <p className="py-10 text-center text-sm text-[#929bad]">
                    Loading developers...
                  </p>
                ) : developersError ? (
                  <p role="alert" className="py-10 text-center text-sm text-red-400">
                    {developersError}
                  </p>
                ) : filtered.length ? (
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
                  {developersLoading
                    ? "Loading community members..."
                    : `${databaseDevelopers.length} registered community members`}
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
                      onBookmark={bookmark}
                      onLikeComment={(commentId) => likeComment(post.id, commentId)}
                      likingCommentIds={likingCommentIds}
                      liking={likingPostIds.includes(post.id)}
                      bookmarking={bookmarkingPostIds.includes(post.id)}
                      onToggleComments={toggleComments}
                      onSubmitComment={submitComment}
                      onDeleteComment={(commentId) =>
                        deleteComment(post.id, commentId)
                      }
                      currentUserId={sessionUser?.id ?? null}
                      commentDraft={commentDrafts[post.id] || ""}
                      onCommentDraftChange={(id, value) =>
                        setCommentDrafts((current) => ({
                          ...current,
                          [id]: value,
                        }))
                      }
                      comments={commentsByPost[post.id] || []}
                      commentsExpanded={expandedCommentsFor.includes(post.id)}
                      commentsLoading={loadingCommentsFor.includes(post.id)}
                      commentSubmitting={submittingCommentFor.includes(post.id)}
                      commentError={commentErrors[post.id] || ""}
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
                          Your profile changes are saved to your DevConnect account.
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

            {screen === "public-profile" && (
              <>
                <Title
                  label="Developer profile"
                  title={viewedProfile?.username || "Public profile"}
                  text="Professional information and areas of expertise."
                />

                {viewedProfileLoading ? (
                  <p className="py-8 text-center text-sm text-[#929caf]">
                    Loading developer profile...
                  </p>
                ) : viewedProfileError ? (
                  <p className="py-8 text-center text-sm text-red-400">
                    {viewedProfileError}
                  </p>
                ) : viewedProfile ? (
                  <div className="overflow-hidden rounded-2xl border border-[#2c3345] bg-[#191f2d]">
                    <div className="h-32 border-b border-[#34374d] bg-[#24243a]" />

                    <div className="p-5 sm:p-8">
                      <div className="flex items-center gap-4">
                        {viewedProfile.avatar ? (
                          <img
                            src={viewedProfile.avatar}
                            alt={viewedProfile.username}
                            className="h-20 w-20 rounded-full object-cover"
                          />
                        ) : (
                          <div className="grid h-20 w-20 place-items-center rounded-full bg-[#706BFF] text-xl font-bold text-white">
                            {(viewedProfile.first_name ||
                              viewedProfile.username ||
                              "?")[0].toUpperCase()}
                          </div>
                        )}

                        <div>
                          <h2 className="text-xl font-bold text-white">
                            {[viewedProfile.first_name, viewedProfile.last_name]
                              .filter(Boolean)
                              .join(" ") || viewedProfile.username}
                          </h2>
                          <p className="mt-1 text-sm text-[#929caf]">
                            @{viewedProfile.username}
                          </p>
                        </div>
                      </div>

                      <div className="mt-7 space-y-5">
                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#929caf]">
                            Professional role
                          </h3>
                          <p className="mt-2 text-sm text-white">
                            {viewedProfile.profile?.job_title || "Not specified"}
                            {viewedProfile.profile?.company
                              ? ` at ${viewedProfile.profile.company}`
                              : ""}
                          </p>
                        </div>

                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#929caf]">
                            Location
                          </h3>
                          <p className="mt-2 text-sm text-white">
                            {viewedProfile.location || "Not specified"}
                          </p>
                        </div>

                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#929caf]">
                            About
                          </h3>
                          <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#c0c7d5]">
                            {viewedProfile.bio || "No biography provided."}
                          </p>
                        </div>

                        <div>
                          <h3 className="text-xs font-semibold uppercase tracking-wide text-[#929caf]">
                            Skills
                          </h3>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {(viewedProfile.profile?.skills || []).length > 0 ? (
                              viewedProfile.profile!.skills!.map((item) => (
                                <span
                                  key={item}
                                  className="rounded-full bg-[#292e43] px-3 py-1 text-xs text-[#c7caff]"
                                >
                                  {item}
                                </span>
                              ))
                            ) : (
                              <p className="text-sm text-[#929caf]">
                                No skills listed.
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <button
                        onClick={() => go("search")}
                        className="mt-8 rounded-lg border border-[#3c4559] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Back to Search
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="py-8 text-center text-sm text-[#929caf]">
                    No developer profile is currently selected.
                  </p>
                )}
              </>
            )}

            {screen === "snippets" && (
              <Snippets
                isAuthenticated={Boolean(sessionUser)}
                currentUserId={sessionUser?.id ?? null}
                onRequireAuth={() => go("auth")}
              />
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
                  onClick={markAllNotificationsRead}
                  disabled={unreadCount === 0}
                  className="text-xs font-semibold text-[#aaa5ff] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Mark all as read
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-[#2b3244] bg-[#191f2d]">
                {notificationsLoading ? (
                  <p className="px-5 py-8 text-center text-sm text-[#8b95a8]">
                    Loading notifications...
                  </p>
                ) : notificationsError ? (
                  <p className="px-5 py-8 text-center text-sm text-red-400">
                    {notificationsError}
                  </p>
                ) : notifications.length === 0 ? (
                  <p className="px-5 py-8 text-center text-sm text-[#8b95a8]">
                    You don't have any notifications yet.
                  </p>
                ) : (
                  notifications.map((notification) => (
                    <button
                      type="button"
                      key={notification.id}
                      onClick={() => {
                        if (!notification.is_read) {
                          void markNotificationRead(notification.id);
                        }
                      }}
                      className={cx(
                        "flex w-full items-center gap-4 border-b border-[#2b3244] px-5 py-5 text-left last:border-0",
                        !notification.is_read && "bg-[#706BFF]/[.07]",
                      )}
                    >
                      {notification.sender?.avatar ? (
                        <img
                          src={notification.sender.avatar}
                          alt=""
                          className="h-11 w-11 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#292f43] text-[#aaa5ff]">
                          <Bell size={18} />
                        </div>
                      )}

                      <div className="min-w-0 flex-1 text-sm text-[#cbd1dd]">
                        <p>
                          <b className="text-white">
                            {notification.sender?.username || notification.title}
                          </b>
                          {notification.sender && notification.title
                            ? ` — ${notification.title}`
                            : ""}
                        </p>

                        <p className="mt-1 text-xs leading-5 text-[#aab3c3]">
                          {notification.message}
                        </p>

                        <p className="mt-1 text-[10px] text-[#7f899d]">
                          {notification.time_ago}
                        </p>
                      </div>

                      {!notification.is_read && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-[#aaa5ff]" />
                      )}
                    </button>
                  ))
                )}
              </div>
            </>
          )}

          {screen === "messages" && (
            sessionUser ? (
              <Messaging currentUserId={sessionUser.id} />
            ) : (
              <div className="rounded-2xl border border-[#2b3244] bg-[#191f2d] p-8 text-center">
                <p className="text-sm text-[#cbd1dd]">
                  Please sign in to access your messages.
                </p>
                <button
                  type="button"
                  onClick={() => openAuth("login")}
                  className="mt-4 rounded-xl bg-[#706BFF] px-5 py-2 text-sm font-semibold text-white"
                >
                  Sign in
                </button>
              </div>
            )
          )}
          </main>

          <aside className="hidden w-[250px] shrink-0 pt-9 xl:block">
            <div className="rounded-2xl border border-[#2c3345] bg-[#191f2d] p-5">
              <h2 className="text-sm font-semibold text-white">
                People you may know
              </h2>

              <div className="mt-5 space-y-4">
                {databaseDevelopers
                  .filter((developer) => developer.id !== sessionUser?.id)
                  .slice(0, 3)
                  .map((developer) => (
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
              Community profiles and posts are loaded from the DevConnect backend.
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
