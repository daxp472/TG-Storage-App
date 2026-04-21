import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:provider/provider.dart';

import '../../models/file_model.dart';
import '../../providers/file_provider.dart';
import '../../services/api_service.dart';
import '../../utils/formatters.dart';
import '../../widgets/app_bottom_nav.dart';
import '../../widgets/upload_zone.dart';
import '../file_detail/file_detail_screen.dart';
import '../home/home_screen.dart';
import '../search/search_screen.dart';

class UploadScreen extends StatefulWidget {
  const UploadScreen({super.key});

  @override
  State<UploadScreen> createState() => _UploadScreenState();
}

class _UploadScreenState extends State<UploadScreen> {
  File? _file;
  String _fileName = '';
  int _fileSize = 0;
  String _type = 'document';
  final _descriptionController = TextEditingController();
  final _tagsController = TextEditingController();
  bool _isUploading = false;
  double _progress = 0;
  String? _errorMessage;
  FileModel? _uploadedFile;

  @override
  void dispose() {
    _descriptionController.dispose();
    _tagsController.dispose();
    super.dispose();
  }

  Future<void> _pickMedia() async {
    final action = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: const Color(0xFF111827),
      builder: (context) {
        return SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(Icons.image_rounded, color: Colors.white),
                title: const Text('Pick image', style: TextStyle(color: Colors.white)),
                onTap: () => Navigator.pop(context, 'image'),
              ),
              ListTile(
                leading: const Icon(Icons.videocam_rounded, color: Colors.white),
                title: const Text('Pick video', style: TextStyle(color: Colors.white)),
                onTap: () => Navigator.pop(context, 'video'),
              ),
            ],
          ),
        );
      },
    );

    if (action == 'image') {
      final picked = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (picked != null) {
        _setSelection(File(picked.path), picked.name, await File(picked.path).length(), 'photo');
      }
    } else if (action == 'video') {
      final picked = await ImagePicker().pickVideo(source: ImageSource.gallery);
      if (picked != null) {
        _setSelection(File(picked.path), picked.name, await File(picked.path).length(), 'video');
      }
    }
  }

  Future<void> _pickAnyFile() async {
    final result = await FilePicker.platform.pickFiles(allowMultiple: false, withData: false);
    final path = result?.files.single.path;
    if (path == null) return;

    final file = File(path);
    final name = result!.files.single.name;
    final size = await file.length();
    _setSelection(file, name, size, _guessType(name));
  }

  void _setSelection(File file, String name, int size, String type) {
    setState(() {
      _file = file;
      _fileName = name;
      _fileSize = size;
      _type = type;
      _uploadedFile = null;
      _errorMessage = null;
      _progress = 0;
    });
  }

  String _guessType(String name) {
    final lower = name.toLowerCase();
    if (lower.endsWith('.mp4') || lower.endsWith('.mov') || lower.endsWith('.mkv') || lower.endsWith('.webm')) {
      return 'video';
    }
    if (lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.png') || lower.endsWith('.gif') || lower.endsWith('.webp')) {
      return 'photo';
    }
    return 'document';
  }

  Future<void> _upload() async {
    if (_file == null) {
      _showSnack('Pick a file first');
      return;
    }

    setState(() {
      _isUploading = true;
      _errorMessage = null;
      _uploadedFile = null;
    });

    try {
      final uploaded = await ApiService.instance.uploadFile(
        file: _file!,
        originalName: _fileName,
        type: _type,
        description: _descriptionController.text,
        tags: _tagsController.text,
        onSendProgress: (sent, total) {
          if (total <= 0) return;
          setState(() => _progress = sent / total);
        },
      );

      if (!mounted) return;
      setState(() => _uploadedFile = uploaded);
      await context.read<FileProvider>().refresh();
      _showSnack('Uploaded!');
    } catch (error) {
      if (!mounted) return;
      setState(() => _errorMessage = error.toString().replaceFirst('Exception: ', ''));
      _showSnack(_errorMessage ?? 'Upload failed');
    } finally {
      if (mounted) {
        setState(() {
          _isUploading = false;
        });
      }
    }
  }

  void _showSnack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(message)));
  }

  void _navigateTo(int index) {
    if (index == 1) return;
    if (index == 0) {
      Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const HomeScreen()));
      return;
    }
    Navigator.of(context).pushReplacement(MaterialPageRoute(builder: (_) => const SearchScreen()));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Upload')),
      bottomNavigationBar: AppBottomNav(currentIndex: 1, onTap: _navigateTo),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          UploadZone(
            file: _file,
            fileName: _fileName.isEmpty ? null : _fileName,
            fileSize: _fileSize > 0 ? formatBytes(_fileSize) : null,
            onTap: _pickMedia,
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _pickMedia,
                  icon: const Icon(Icons.play_circle_outline_rounded),
                  label: const Text('Pick Image/Video'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton.icon(
                  onPressed: _pickAnyFile,
                  icon: const Icon(Icons.attach_file_rounded),
                  label: const Text('Pick Any File'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _descriptionController,
            maxLines: 3,
            decoration: const InputDecoration(
              labelText: 'Description',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _tagsController,
            decoration: const InputDecoration(
              labelText: 'Tags',
              hintText: 'comma,separated,tags',
              border: OutlineInputBorder(),
            ),
          ),
          const SizedBox(height: 16),
          if (_isUploading) ...[
            LinearProgressIndicator(value: _progress),
            const SizedBox(height: 8),
            Text('${(_progress * 100).toStringAsFixed(0)}% uploaded', style: const TextStyle(color: Colors.white60)),
            const SizedBox(height: 16),
          ],
          SizedBox(
            height: 52,
            child: ElevatedButton(
              onPressed: _isUploading ? null : _upload,
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFF2563EB)),
              child: Text(_isUploading ? 'Uploading...' : 'Upload to Telegram'),
            ),
          ),
          if (_uploadedFile != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF0F172A),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFF243044)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Uploaded!', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w700, color: Colors.white)),
                  const SizedBox(height: 8),
                  TextButton(
                    onPressed: () {
                      Navigator.of(context).push(
                        MaterialPageRoute(builder: (_) => FileDetailScreen(fileId: _uploadedFile!.id)),
                      );
                    },
                    child: const Text('View file'),
                  ),
                ],
              ),
            ),
          ],
          if (_errorMessage != null) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: const Color(0xFF3F1F25),
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: const Color(0xFF7F1D1D)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(_errorMessage!, style: const TextStyle(color: Colors.white)),
                  const SizedBox(height: 12),
                  TextButton(
                    onPressed: _upload,
                    child: const Text('Retry'),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}
