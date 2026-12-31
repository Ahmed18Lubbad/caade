declare module '@prisma/client' {
  export class PrismaClient {
    constructor(options?: Record<string, unknown>);
    adminSession: any;
    adminUser: any;
    siteContent: any;
    newsItem: any;
    project: any;
    program: any;
    partner: any;
    boardMember: any;
    oversightMember: any;
    galleryItem: any;
    heroImage: any;
    institutionFact: any;
    mediaFile: any;
    contactMessage: any;
    auditLog: any;
    $disconnect(): Promise<void>;
    $transaction<T>(fn: (transaction: any) => Promise<T>): Promise<T>;
  }
}
