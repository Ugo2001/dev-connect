export type Developer = { id: number; name: string; role: string; location: string; bio: string; skills: string[]; avatar: string; online?: boolean };
export type Post = { id: number; author: Developer; time: string; content: string; tags: string[]; likes: number; comments: number; liked?: boolean };

export const me: Developer = { id: 1, name: "Alex Morgan", role: "Backend Engineer at Vercel", location: "Brooklyn, NY", bio: "Building reliable systems and thoughtful developer tools. Currently exploring distributed databases and the edges of what's possible with TypeScript.", skills: ["Python", "Django", "PostgreSQL", "Redis", "AWS"], avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=160&h=160&fit=crop&crop=faces", online: true };
export const developers: Developer[] = [
  { id: 2, name: "Maya Chen", role: "Staff Engineer · Linear", location: "San Francisco, CA", bio: "Making complex systems feel simple. Open source maintainer and systems design enthusiast.", skills: ["Rust", "Distributed Systems", "Go"], avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=160&h=160&fit=crop&crop=faces", online: true },
  { id: 3, name: "Jordan Lee", role: "Full-stack Engineer · Stripe", location: "Toronto, Canada", bio: "A product-minded engineer who loves elegant APIs and weekend hackathons.", skills: ["React", "TypeScript", "Node.js"], avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=160&h=160&fit=crop&crop=faces" },
  { id: 4, name: "Priya Nair", role: "ML Engineer · Hugging Face", location: "London, UK", bio: "Bringing practical machine learning to products people actually use.", skills: ["Python", "PyTorch", "MLOps"], avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=160&h=160&fit=crop&crop=faces", online: true },
  { id: 5, name: "Theo Williams", role: "Frontend Engineer · Figma", location: "Austin, TX", bio: "Design systems, delightful interfaces, and the little details that matter.", skills: ["React", "CSS", "Design Systems"], avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=160&h=160&fit=crop&crop=faces" },
  { id: 6, name: "Sam Rivera", role: "DevOps Engineer · GitLab", location: "Berlin, Germany", bio: "Helping teams ship with confidence through better infrastructure.", skills: ["Kubernetes", "AWS", "Terraform"], avatar: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?w=160&h=160&fit=crop&crop=faces" },
  { id: 7, name: "Noah Kim", role: "Indie Developer", location: "Seoul, South Korea", bio: "Building small useful things for the open web. Always happy to pair.", skills: ["Next.js", "TypeScript", "PostgreSQL"], avatar: "https://images.unsplash.com/photo-1504257432389-52343af06ae3?w=160&h=160&fit=crop&crop=faces" },
];
export const mockPosts: Post[] = [
  { id: 1, author: developers[0], time: "2h ago", content: "We just open-sourced our internal tool for visualizing Postgres query plans. It started as a tiny Friday project and became something the whole team reaches for daily. Sometimes the best developer tools are the ones you build to solve your own annoyance.", tags: ["opensource", "postgresql", "devtools"], likes: 48, comments: 12 },
  { id: 2, author: developers[2], time: "4h ago", content: "A thing I wish I'd learned sooner: optimizing for readability is optimizing for your future self. Fancy abstractions are fun, but the code you can understand six months later is the code that wins.", tags: ["engineering", "career"], likes: 31, comments: 8 },
  { id: 3, author: developers[3], time: "Yesterday", content: "Our team finally shipped the first version of our open-source embedding evaluation toolkit. We learned a lot about making ML benchmarks reproducible (spoiler: it's harder than it looks). Happy to share notes with anyone working in this space!", tags: ["machinelearning", "opensource"], likes: 64, comments: 19 },
];
export const mockNotifications = [
  { name: "Maya Chen", action: "and 3 others liked your post", time: "12 min ago", avatar: developers[0].avatar, unread: true },
  { name: "Priya Nair", action: "started following you", time: "1 hour ago", avatar: developers[2].avatar, unread: true },
  { name: "Jordan Lee", action: "mentioned you in a comment", time: "3 hours ago", avatar: developers[1].avatar, unread: false },
];
/** Central integration boundary. No routes or payload schemas are assumed until the backend contract is supplied. */
export const api = {
  configured: false,
  async request<T>(_path: string, _options?: RequestInit): Promise<T> {
    throw new Error("The Django API is not connected. This prototype uses local mock data.");
  },
};
