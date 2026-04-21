import 'dart:io';

import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

import '../models/file_model.dart';

const String baseUrl = 'http://YOUR_SERVER_IP:5000/api';

class FileDetailResult {
  final FileModel file;
  final String downloadUrl;

  FileDetailResult({required this.file, required this.downloadUrl});
}

class ApiService {
  ApiService._internal();

  static final ApiService instance = ApiService._internal();

  final FlutterSecureStorage _storage = const FlutterSecureStorage();
  late final Dio _dio = Dio(
    BaseOptions(
      baseUrl: baseUrl,
      connectTimeout: const Duration(seconds: 30),
      receiveTimeout: const Duration(seconds: 30),
    ),
  )..interceptors.add(
      QueuedInterceptorsWrapper(
        onRequest: (options, handler) async {
          final token = await _storage.read(key: 'tg_storage_token');
          if (token != null && token.isNotEmpty) {
            options.headers['Authorization'] = 'Bearer $token';
          }
          handler.next(options);
        },
      ),
    );

  Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await _dio.post('/auth/login', data: {
      'email': email,
      'password': password,
    });

    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<List<FileModel>> getFiles({String? type, String? search, int page = 1, int limit = 100}) async {
    final response = await _dio.get(
      '/files',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (type != null && type.isNotEmpty && type != 'all') 'type': type,
        if (search != null && search.isNotEmpty) 'search': search,
      },
    );

    final items = (response.data['items'] as List<dynamic>? ?? const []);
    return items.map((item) => FileModel.fromJson(Map<String, dynamic>.from(item as Map))).toList();
  }

  Future<Map<String, dynamic>> getFilesResponse({String? type, String? search, int page = 1, int limit = 100}) async {
    final response = await _dio.get(
      '/files',
      queryParameters: {
        'page': page,
        'limit': limit,
        if (type != null && type.isNotEmpty && type != 'all') 'type': type,
        if (search != null && search.isNotEmpty) 'search': search,
      },
    );

    return Map<String, dynamic>.from(response.data as Map);
  }

  Future<FileDetailResult> getFileById(String id) async {
    final response = await _dio.get('/files/$id');
    final data = Map<String, dynamic>.from(response.data as Map);
    return FileDetailResult(
      file: FileModel.fromJson(Map<String, dynamic>.from(data['file'] as Map)),
      downloadUrl: data['downloadUrl']?.toString() ?? '',
    );
  }

  Future<FileModel> uploadFile({
    required File file,
    required String originalName,
    required String type,
    String description = '',
    String tags = '',
    void Function(int sent, int total)? onSendProgress,
  }) async {
    final formData = FormData.fromMap({
      'file': await MultipartFile.fromFile(file.path, filename: originalName),
      'original_name': originalName,
      'type': type,
      if (description.trim().isNotEmpty) 'description': description.trim(),
      if (tags.trim().isNotEmpty) 'tags': tags.trim(),
    });

    final response = await _dio.post(
      '/upload',
      data: formData,
      onSendProgress: onSendProgress,
      options: Options(contentType: 'multipart/form-data'),
    );

    final data = Map<String, dynamic>.from(response.data as Map);
    return FileModel.fromJson(Map<String, dynamic>.from(data['file'] as Map));
  }

  Future<void> deleteFile(String id) async {
    await _dio.delete('/files/$id');
  }

  Future<String?> readToken() {
    return _storage.read(key: 'tg_storage_token');
  }

  Future<void> writeToken(String? token) async {
    if (token == null || token.isEmpty) {
      await _storage.delete(key: 'tg_storage_token');
    } else {
      await _storage.write(key: 'tg_storage_token', value: token);
    }
  }
}
