import 'package:flutter/foundation.dart';

import '../models/file_model.dart';
import '../services/api_service.dart';

class FileProvider extends ChangeNotifier {
  final ApiService _apiService = ApiService.instance;

  List<FileModel> files = [];
  bool isLoading = false;
  String? error;
  String currentFilter = 'all';
  String currentSearch = '';

  Future<void> loadFiles({String filter = 'all', String search = ''}) async {
    isLoading = true;
    error = null;
    currentFilter = filter;
    currentSearch = search;
    notifyListeners();

    try {
      files = await _apiService.getFiles(type: filter, search: search, limit: 100);
    } catch (e) {
      error = e.toString();
    } finally {
      isLoading = false;
      notifyListeners();
    }
  }

  Future<void> refresh() => loadFiles(filter: currentFilter, search: currentSearch);

  Future<void> searchFiles(String search) => loadFiles(filter: currentFilter, search: search);
}
