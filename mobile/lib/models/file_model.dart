class FileModel {
  final String id;
  final String fileId;
  final String fileUniqueId;
  final String originalName;
  final String mimeType;
  final int size;
  final String type;
  final List<String> tags;
  final String description;
  final int telegramMessageId;
  final String thumbnailFileId;
  final DateTime? createdAt;

  FileModel({
    required this.id,
    required this.fileId,
    required this.fileUniqueId,
    required this.originalName,
    required this.mimeType,
    required this.size,
    required this.type,
    required this.tags,
    required this.description,
    required this.telegramMessageId,
    required this.thumbnailFileId,
    required this.createdAt,
  });

  factory FileModel.fromJson(Map<String, dynamic> json) {
    return FileModel(
      id: json['_id']?.toString() ?? '',
      fileId: json['file_id']?.toString() ?? '',
      fileUniqueId: json['file_unique_id']?.toString() ?? '',
      originalName: json['original_name']?.toString() ?? '',
      mimeType: json['mime_type']?.toString() ?? '',
      size: (json['size'] as num?)?.toInt() ?? 0,
      type: json['type']?.toString() ?? 'document',
      tags: (json['tags'] as List<dynamic>?)?.map((tag) => tag.toString()).toList() ?? const [],
      description: json['description']?.toString() ?? '',
      telegramMessageId: (json['telegram_message_id'] as num?)?.toInt() ?? 0,
      thumbnailFileId: json['thumbnail_file_id']?.toString() ?? '',
      createdAt: json['created_at'] != null ? DateTime.tryParse(json['created_at'].toString()) : null,
    );
  }
}
