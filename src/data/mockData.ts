export const mockDevelopers = [
  { id: 1, name: "Priya Sharma", role: "Staff Engineer · Open source", location: "San Francisco, CA", avatar: "https://i.pravatar.cc/100?img=47", bio: "Building tools that make developers more productive. Maintainer of a few things you might use.", skills: ["TypeScript", "React", "Node.js", "GraphQL"], openToWork: false },
  { id: 2, name: "Marcus Chen", role: "Platform Engineer", location: "Seattle, WA", avatar: "https://i.pravatar.cc/100?img=11", bio: "Infrastructure enthusiast. Making systems reliable, observable, and a little more fun.", skills: ["Python", "Kubernetes", "AWS", "PostgreSQL"], openToWork: true },
  { id: 3, name: "Sofia Reyes", role: "Full-stack Developer", location: "Austin, TX", avatar: "https://i.pravatar.cc/100?img=44", bio: "Design-minded engineer helping early-stage teams turn good ideas into great products.", skills: ["React", "TypeScript", "Django", "Figma"], openToWork: true },
  { id: 4, name: "James Okafor", role: "Backend Engineer", location: "London, UK", avatar: "https://i.pravatar.cc/100?img=60", bio: "Distributed systems and data pipelines. Curious about how things work under the hood.", skills: ["Go", "Python", "PostgreSQL", "Redis"], openToWork: false },
  { id: 5, name: "Aisha Patel", role: "Developer Advocate", location: "Toronto, CA", avatar: "https://i.pravatar.cc/100?img=49", bio: "I help developers discover great tools and share what I learn along the way.", skills: ["JavaScript", "React", "Docker", "Writing"], openToWork: true },
  { id: 6, name: "Theo Laurent", role: "Systems Engineer", location: "Berlin, DE", avatar: "https://i.pravatar.cc/100?img=13", bio: "Exploring Rust, compilers, and the delightful details of low-level software.", skills: ["Rust", "Go", "Kubernetes", "Linux"], openToWork: false },
  { id: 7, name: "Nina Park", role: "Data Engineer", location: "New York, NY", avatar: "https://i.pravatar.cc/100?img=45", bio: "Building trustworthy data platforms and helping teams make better decisions.", skills: ["Python", "PostgreSQL", "AWS", "Docker"], openToWork: true },
  { id: 8, name: "Ethan Williams", role: "Frontend Engineer", location: "Portland, OR", avatar: "https://i.pravatar.cc/100?img=52", bio: "Crafting accessible, fast interfaces and advocating for great developer experience.", skills: ["TypeScript", "React", "Figma", "JavaScript"], openToWork: false },
];

export const mockPosts = [
  { id: 101, author: "Priya Sharma", role: "Staff Engineer at Linear", avatar: "https://i.pravatar.cc/100?img=47", time: "2h ago", body: "Spent the week simplifying a service that had grown a little too clever. The best refactor is often deleting the abstraction nobody needs. What’s your favorite example of less code being more?", tag: ["engineering", "craft"], likes: 24, comments: 8 },
  { id: 102, author: "Marcus Chen", role: "Platform Engineer", avatar: "https://i.pravatar.cc/100?img=11", time: "5h ago", body: "We just shipped our first internal platform self-service flow. The real win wasn't fewer tickets — it was giving product teams back the confidence to experiment. Happy to share what we learned.", tag: ["platformengineering", "devex"], likes: 39, comments: 12 },
  { id: 103, author: "Sofia Reyes", role: "Full-stack Developer", avatar: "https://i.pravatar.cc/100?img=44", time: "1d ago", body: "A tiny reminder for anyone building a side project: showing up consistently beats waiting for the perfect weekend. One small commit today is still progress. ✨", tag: ["buildinpublic"], likes: 61, comments: 14 },
];

export const mockNotifications = [
  { id: 1, name: "Priya Sharma", avatar: "https://i.pravatar.cc/100?img=47", action: "started following you.", target: "", time: "12 minutes ago" },
  { id: 2, name: "Marcus Chen", avatar: "https://i.pravatar.cc/100?img=11", action: "mentioned you in a discussion about", target: "platform engineering", time: "1 hour ago" },
  { id: 3, name: "Sofia Reyes", avatar: "https://i.pravatar.cc/100?img=44", action: "and 8 others liked your post.", target: "", time: "3 hours ago" },
  { id: 4, name: "James Okafor", avatar: "https://i.pravatar.cc/100?img=60", action: "commented on your post:", target: "Great perspective — thanks for sharing!", time: "Yesterday" },
];
